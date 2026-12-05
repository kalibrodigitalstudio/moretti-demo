/* ==========================================================================
   MORETTI MODULAR CONTRACTOR — BLENDER .GLB WEBGL STUDIO ENGINE (arch3d.js)
   Caricatore binario nativo glTF 2.0 (.glb), estrazione spigoli CAD,
   scomposizione stratigrafica BIM, piano di sezione 3D e raycasting.
   ========================================================================== */

(function (global) {
  'use strict';

  const glbCache = new Map();
  const activeInlinePool = [];
  const MAX_INLINE_CONTEXTS = 5;

  /* ------------------------------------------------------------------------
     ALGEBRA MATRICIALE 4x4 & QUATERNIONI (PER NODAL HIERARCHY GLTF 2.0)
     ------------------------------------------------------------------------ */
  function mat4Identity() {
    return new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1
    ]);
  }

  function mat4Multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function mat4FromTRS(t, q, s) {
    const tx = t ? t[0] : 0, ty = t ? t[1] : 0, tz = t ? t[2] : 0;
    const x = q ? q[0] : 0, y = q ? q[1] : 0, z = q ? q[2] : 0, w = q ? q[3] : 1;
    const sx = s ? s[0] : 1, sy = s ? s[1] : 1, sz = s ? s[2] : 1;

    const x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2;
    const yy = y * y2, yz = y * z2, zz = z * z2;
    const wx = w * x2, wy = w * y2, wz = w * z2;

    return new Float32Array([
      (1 - (yy + zz)) * sx, (xy + wz) * sx,       (xz - wy) * sx,       0,
      (xy - wz) * sy,       (1 - (xx + zz)) * sy, (yz + wx) * sy,       0,
      (xz + wy) * sz,       (yz - wx) * sz,       (1 - (xx + yy)) * sz, 0,
      tx,                   ty,                   tz,                   1
    ]);
  }

  function mat4Translation(tx, ty, tz) {
    return new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      tx, ty, tz, 1
    ]);
  }

  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, (2 * far * near) * nf, 0
    ]);
  }

  function mat4LookAt(eye, center, up) {
    let zx = eye[0] - center[0];
    let zy = eye[1] - center[1];
    let zz = eye[2] - center[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1
    ]);
  }

  function mat4Invert(m) {
    const inv = new Float32Array(16);
    inv[0] = m[5]*m[10]*m[15] - m[5]*m[11]*m[14] - m[9]*m[6]*m[15] + m[9]*m[7]*m[14] + m[13]*m[6]*m[11] - m[13]*m[7]*m[10];
    inv[4] = -m[4]*m[10]*m[15] + m[4]*m[11]*m[14] + m[8]*m[6]*m[15] - m[8]*m[7]*m[14] - m[12]*m[6]*m[11] + m[12]*m[7]*m[10];
    inv[8] = m[4]*m[9]*m[15] - m[4]*m[11]*m[13] - m[8]*m[5]*m[15] + m[8]*m[7]*m[13] + m[12]*m[5]*m[11] - m[12]*m[7]*m[9];
    inv[12] = -m[4]*m[9]*m[14] + m[4]*m[10]*m[13] + m[8]*m[5]*m[14] - m[8]*m[6]*m[13] - m[12]*m[5]*m[10] + m[12]*m[6]*m[9];
    inv[1] = -m[1]*m[10]*m[15] + m[1]*m[11]*m[14] + m[9]*m[2]*m[15] - m[9]*m[3]*m[14] - m[13]*m[2]*m[11] + m[13]*m[3]*m[10];
    inv[5] = m[0]*m[10]*m[15] - m[0]*m[11]*m[14] - m[8]*m[2]*m[15] + m[8]*m[3]*m[14] + m[12]*m[2]*m[11] - m[12]*m[3]*m[10];
    inv[9] = -m[0]*m[9]*m[15] + m[0]*m[11]*m[13] + m[8]*m[1]*m[15] - m[8]*m[3]*m[13] - m[12]*m[1]*m[11] + m[12]*m[3]*m[9];
    inv[13] = m[0]*m[9]*m[14] - m[0]*m[10]*m[13] - m[8]*m[1]*m[14] + m[8]*m[2]*m[13] + m[12]*m[1]*m[10] - m[12]*m[2]*m[9];
    inv[2] = m[1]*m[6]*m[15] - m[1]*m[7]*m[14] - m[5]*m[2]*m[15] + m[5]*m[3]*m[14] + m[13]*m[2]*m[7] - m[13]*m[3]*m[6];
    inv[6] = -m[0]*m[6]*m[15] + m[0]*m[7]*m[14] + m[4]*m[2]*m[15] - m[4]*m[3]*m[14] - m[12]*m[2]*m[7] + m[12]*m[3]*m[6];
    inv[10] = m[0]*m[5]*m[15] - m[0]*m[7]*m[13] - m[4]*m[1]*m[15] + m[4]*m[3]*m[13] + m[12]*m[1]*m[7] - m[12]*m[3]*m[5];
    inv[14] = -m[0]*m[5]*m[14] + m[0]*m[6]*m[13] + m[4]*m[1]*m[14] - m[4]*m[2]*m[13] - m[12]*m[1]*m[6] + m[12]*m[2]*m[5];
    inv[3] = -m[1]*m[6]*m[11] + m[1]*m[7]*m[10] + m[5]*m[2]*m[11] - m[5]*m[3]*m[10] - m[9]*m[2]*m[7] + m[9]*m[3]*m[6];
    inv[7] = m[0]*m[6]*m[11] - m[0]*m[7]*m[10] - m[4]*m[2]*m[11] + m[4]*m[3]*m[10] + m[8]*m[2]*m[7] - m[8]*m[3]*m[6];
    inv[11] = -m[0]*m[5]*m[11] + m[0]*m[7]*m[9] + m[4]*m[1]*m[11] - m[4]*m[3]*m[9] - m[8]*m[1]*m[7] + m[8]*m[3]*m[5];
    inv[15] = m[0]*m[5]*m[10] - m[0]*m[6]*m[9] - m[4]*m[1]*m[10] + m[4]*m[2]*m[9] + m[8]*m[1]*m[6] - m[8]*m[2]*m[5];

    let det = m[0]*inv[0] + m[1]*inv[4] + m[2]*inv[8] + m[3]*inv[12];
    if (Math.abs(det) < 1e-8) return null;
    det = 1.0 / det;
    for (let i = 0; i < 16; i++) inv[i] *= det;
    return inv;
  }

  function transformPoint(x, y, z, m) {
    return [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14]
    ];
  }

  function transformNormal(nx, ny, nz, m) {
    const rx = m[0] * nx + m[4] * ny + m[8] * nz;
    const ry = m[1] * nx + m[5] * ny + m[9] * nz;
    const rz = m[2] * nx + m[6] * ny + m[10] * nz;
    const l = Math.hypot(rx, ry, rz) || 1;
    return [rx / l, ry / l, rz / l];
  }

  function unprojectPoint(ndcX, ndcY, ndcZ, invPV) {
    const x = invPV[0]*ndcX + invPV[4]*ndcY + invPV[8]*ndcZ + invPV[12];
    const y = invPV[1]*ndcX + invPV[5]*ndcY + invPV[9]*ndcZ + invPV[13];
    const z = invPV[2]*ndcX + invPV[6]*ndcY + invPV[10]*ndcZ + invPV[14];
    const w = invPV[3]*ndcX + invPV[7]*ndcY + invPV[11]*ndcZ + invPV[15] || 1;
    return [x / w, y / w, z / w];
  }

  function intersectRayTriangle(orig, dir, v0, v1, v2) {
    const EPS = 1e-6;
    const e1x = v1[0] - v0[0], e1y = v1[1] - v0[1], e1z = v1[2] - v0[2];
    const e2x = v2[0] - v0[0], e2y = v2[1] - v0[1], e2z = v2[2] - v0[2];
    const px = dir[1]*e2z - dir[2]*e2y;
    const py = dir[2]*e2x - dir[0]*e2z;
    const pz = dir[0]*e2y - dir[1]*e2x;
    const det = e1x*px + e1y*py + e1z*pz;
    if (Math.abs(det) < EPS) return null;
    const invDet = 1.0 / det;
    const tx = orig[0] - v0[0], ty = orig[1] - v0[1], tz = orig[2] - v0[2];
    const u = (tx*px + ty*py + tz*pz) * invDet;
    if (u < 0.0 || u > 1.0) return null;
    const qx = ty*e1z - tz*e1y;
    const qy = tz*e1x - tx*e1z;
    const qz = tx*e1y - ty*e1x;
    const v = (dir[0]*qx + dir[1]*qy + dir[2]*qz) * invDet;
    if (v < 0.0 || u + v > 1.0) return null;
    const t = (e2x*qx + e2y*qy + e2z*qz) * invDet;
    return t > EPS ? t : null;
  }

  /* ------------------------------------------------------------------------
     PARSER NATIVO GLTF 2.0 BINARIO (.GLB) GENERATO DA BLENDER 5.3
     Estrae nodi, proprietà BIM custom, materiali PBR e spigoli CAD nitidi
     ------------------------------------------------------------------------ */
  function readAccessor(gltf, binBuffer, accessorIdx) {
    const acc = gltf.accessors[accessorIdx];
    const bv = gltf.bufferViews[acc.bufferView];
    const byteOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const numComps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[acc.type] || 1;
    const count = acc.count * numComps;

    // Se non c'è byteStride speciale, vista tipizzata diretta
    const compSize = acc.componentType === 5126 ? 4 : (acc.componentType === 5125 ? 4 : (acc.componentType === 5123 ? 2 : 1));
    const stride = bv.byteStride || (numComps * compSize);

    if (stride === numComps * compSize && (byteOffset % compSize === 0)) {
      if (acc.componentType === 5126) return new Float32Array(binBuffer, byteOffset, count);
      if (acc.componentType === 5125) return new Uint32Array(binBuffer, byteOffset, count);
      if (acc.componentType === 5123) return new Uint16Array(binBuffer, byteOffset, count);
      if (acc.componentType === 5121) return new Uint8Array(binBuffer, byteOffset, count);
    }

    // Fallback per bufferView interlacciati
    const dv = new DataView(binBuffer);
    const out = acc.componentType === 5126 ? new Float32Array(count) : new Uint32Array(count);
    for (let i = 0; i < acc.count; i++) {
      const base = byteOffset + i * stride;
      for (let c = 0; c < numComps; c++) {
        if (acc.componentType === 5126) out[i * numComps + c] = dv.getFloat32(base + c * 4, true);
        else if (acc.componentType === 5125) out[i * numComps + c] = dv.getUint32(base + c * 4, true);
        else if (acc.componentType === 5123) out[i * numComps + c] = dv.getUint16(base + c * 2, true);
        else out[i * numComps + c] = dv.getUint8(base + c);
      }
    }
    return out;
  }

  function extractFeatureEdges(positions) {
    // Raggruppa gli spigoli geometrici quantizzati e disegna solo i contorni reali (non le diagonali dei quad!)
    const edgeMap = new Map();
    const q = (v) => Math.round(v * 2000);
    const keyPt = (x, y, z) => `${q(x)},${q(y)},${q(z)}`;

    const triCount = positions.length / 9;
    for (let t = 0; t < triCount; t++) {
      const b = t * 9;
      const p0 = [positions[b], positions[b + 1], positions[b + 2]];
      const p1 = [positions[b + 3], positions[b + 4], positions[b + 5]];
      const p2 = [positions[b + 6], positions[b + 7], positions[b + 8]];

      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
      const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const nl = Math.hypot(nx, ny, nz);
      if (nl < 1e-9) continue;
      nx /= nl; ny /= nl; nz /= nl;

      const pts = [p0, p1, p2];
      const keys = [keyPt(p0[0], p0[1], p0[2]), keyPt(p1[0], p1[1], p1[2]), keyPt(p2[0], p2[1], p2[2])];

      for (let e = 0; e < 3; e++) {
        const next = (e + 1) % 3;
        const kA = keys[e], kB = keys[next];
        const eKey = kA < kB ? `${kA}|${kB}` : `${kB}|${kA}`;
        const existing = edgeMap.get(eKey);
        if (!existing) {
          edgeMap.set(eKey, { a: pts[e], b: pts[next], n1: [nx, ny, nz], count: 1, sharp: false });
        } else {
          existing.count++;
          const dot = existing.n1[0] * nx + existing.n1[1] * ny + existing.n1[2] * nz;
          if (dot < 0.93) existing.sharp = true;
        }
      }
    }

    const lines = [];
    for (const item of edgeMap.values()) {
      if (item.count === 1 || item.sharp) {
        lines.push(item.a[0], item.a[1], item.a[2], item.b[0], item.b[1], item.b[2]);
      }
    }
    return new Float32Array(lines);
  }

  // Colori linear->sRGB morbidi e ID shader per texture procedurali sottili
  const MAT_TYPE_ID = {
    concrete: 1,
    concrete_dark: 1,
    concrete_white: 1,
    topping: 1,
    glulam: 2,
    glulam_light: 2,
    steel: 3,
    steel_galv: 3,
    alucobond: 3,
    rebar: 3,
    pv: 3,
    stone: 4,
    terracotta: 4,
    corten: 4,
    verde_alpi: 4,
    glass: 5,
    eps: 6
  };

  function linearToSrgb(c) {
    return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1.0 / 2.4) - 0.055;
  }

  function parseGLBBinary(arrayBuffer) {
    const dv = new DataView(arrayBuffer);
    const magic = dv.getUint32(0, true);
    if (magic !== 0x46546C67) {
      throw new Error('Formato GLB non valido');
    }

    const jsonLen = dv.getUint32(12, true);
    const jsonBytes = new Uint8Array(arrayBuffer, 20, jsonLen);
    const gltf = JSON.parse(new TextDecoder('utf-8').decode(jsonBytes));

    const binChunkHeader = 20 + jsonLen;
    const binOffset = binChunkHeader + 8;
    const binSlice = arrayBuffer.slice(binOffset);

    const parsedNodes = [];
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

    function visitNode(nodeIdx, parentMat) {
      const node = gltf.nodes[nodeIdx];
      let localMat = mat4Identity();
      if (node.matrix) {
        localMat = new Float32Array(node.matrix);
      } else if (node.translation || node.rotation || node.scale) {
        localMat = mat4FromTRS(node.translation, node.rotation, node.scale);
      }
      const worldMat = mat4Multiply(parentMat, localMat);

      if (node.mesh !== undefined) {
        const mesh = gltf.meshes[node.mesh];
        const extras = node.extras || mesh.extras || {};

        for (const prim of mesh.primitives) {
          const posAcc = readAccessor(gltf, binSlice, prim.attributes.POSITION);
          const normAcc = prim.attributes.NORMAL !== undefined
            ? readAccessor(gltf, binSlice, prim.attributes.NORMAL)
            : null;
          const idxAcc = prim.indices !== undefined
            ? readAccessor(gltf, binSlice, prim.indices)
            : null;

          const vertCount = idxAcc ? idxAcc.length : posAcc.length / 3;
          const positions = new Float32Array(vertCount * 3);
          const normals = new Float32Array(vertCount * 3);

          for (let i = 0; i < vertCount; i++) {
            const vi = idxAcc ? idxAcc[i] : i;
            const wp = transformPoint(posAcc[vi * 3], posAcc[vi * 3 + 1], posAcc[vi * 3 + 2], worldMat);
            positions[i * 3] = wp[0];
            positions[i * 3 + 1] = wp[1];
            positions[i * 3 + 2] = wp[2];

            if (wp[0] < minX) minX = wp[0];
            if (wp[0] > maxX) maxX = wp[0];
            if (wp[1] < minY) minY = wp[1];
            if (wp[1] > maxY) maxY = wp[1];
            if (wp[2] < minZ) minZ = wp[2];
            if (wp[2] > maxZ) maxZ = wp[2];

            if (normAcc) {
              const wn = transformNormal(normAcc[vi * 3], normAcc[vi * 3 + 1], normAcc[vi * 3 + 2], worldMat);
              normals[i * 3] = wn[0];
              normals[i * 3 + 1] = wn[1];
              normals[i * 3 + 2] = wn[2];
            }
          }

          // Calcola normali per faccia se mancanti
          if (!normAcc) {
            for (let i = 0; i < positions.length; i += 9) {
              const ux = positions[i + 3] - positions[i];
              const uy = positions[i + 4] - positions[i + 1];
              const uz = positions[i + 5] - positions[i + 2];
              const vx = positions[i + 6] - positions[i];
              const vy = positions[i + 7] - positions[i + 1];
              const vz = positions[i + 8] - positions[i + 2];
              let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
              const l = Math.hypot(nx, ny, nz) || 1;
              nx /= l; ny /= l; nz /= l;
              for (let k = 0; k < 3; k++) {
                normals[i + k * 3] = nx;
                normals[i + k * 3 + 1] = ny;
                normals[i + k * 3 + 2] = nz;
              }
            }
          }

          let baseColor = [0.80, 0.81, 0.82];
          let alpha = 1.0;
          let matName = extras.mat_type || 'concrete';
          if (prim.material !== undefined && gltf.materials && gltf.materials[prim.material]) {
            const gmat = gltf.materials[prim.material];
            if (gmat.name) matName = gmat.name;
            const bcf = gmat.pbrMetallicRoughness && gmat.pbrMetallicRoughness.baseColorFactor;
            if (bcf) {
              baseColor = [
                Math.min(1, linearToSrgb(bcf[0])),
                Math.min(1, linearToSrgb(bcf[1])),
                Math.min(1, linearToSrgb(bcf[2]))
              ];
              alpha = bcf[3] !== undefined ? bcf[3] : 1.0;
            }
            if (matName === 'glass' && alpha > 0.85) alpha = 0.46;
          }

          const edges = extractFeatureEdges(positions);
          parsedNodes.push({
            name: node.name || 'Elemento',
            partId: extras.part_id || node.name || 'part',
            partLabel: extras.part_label || node.name || 'Componente Strutturale',
            prefabLink: extras.prefab_link || '',
            matType: matName,
            matId: MAT_TYPE_ID[matName] || 1,
            color: baseColor,
            alpha,
            edgeColor: [baseColor[0] * 0.48, baseColor[1] * 0.48, baseColor[2] * 0.50],
            explode: [
              Number(extras.explode_x) || 0,
              Number(extras.explode_y) || 0,
              Number(extras.explode_z) || 0
            ],
            positions,
            normals,
            edges
          });
        }
      }

      if (node.children) {
        for (const childIdx of node.children) {
          visitNode(childIdx, worldMat);
        }
      }
    }

    const scene = gltf.scenes[gltf.scene || 0];
    const rootMat = mat4Identity();
    for (const rootIdx of scene.nodes) {
      visitNode(rootIdx, rootMat);
    }

    const spanX = isFinite(maxX - minX) ? (maxX - minX) : 4;
    const spanY = isFinite(maxY - minY) ? (maxY - minY) : 3;
    const spanZ = isFinite(maxZ - minZ) ? (maxZ - minZ) : 4;
    const maxSpan = Math.max(spanX, spanY, spanZ, 1.2);
    const center = [
      isFinite(minX) ? 0.5 * (minX + maxX) : 0,
      isFinite(minY) ? 0.5 * (minY + maxY) : 0.8,
      isFinite(minZ) ? 0.5 * (minZ + maxZ) : 0
    ];

    const gridSize = Math.ceil(Math.max(spanX, spanZ) * 1.45);
    const gridY = (isFinite(minY) ? minY : 0) - 0.04;
    const grid = createDraftingGrid(gridSize, gridSize, Math.max(0.4, gridSize / 12), gridY);

    return {
      nodes: parsedNodes,
      bounds: { minX, maxX, minY, maxY, minZ, maxZ, spanX, spanY, spanZ, maxSpan },
      center,
      fitDistance: Math.max(3.8, maxSpan * 1.52),
      grid
    };
  }

  function decodeBase64ToArrayBuffer(b64) {
    const binStr = atob(b64);
    const len = binStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binStr.charCodeAt(i);
    }
    return bytes.buffer;
  }

  function loadGLBScene(url) {
    const cleanUrl = String(url || '').replace(/^\.?\//, '');
    if (glbCache.has(cleanUrl)) {
      return Promise.resolve(glbCache.get(cleanUrl));
    }

    // 1. Caricamento immediato da bundle locale (funziona anche aprendo index.html via file:// senza server!)
    const bundle = global.MORETTI_GLB_BUNDLE;
    if (bundle && bundle[cleanUrl]) {
      try {
        const ab = decodeBase64ToArrayBuffer(bundle[cleanUrl]);
        const parsed = parseGLBBinary(ab);
        glbCache.set(cleanUrl, parsed);
        return Promise.resolve(parsed);
      } catch (err) {
        console.error('Errore decodifica bundle GLB:', cleanUrl, err);
      }
    }

    // 2. Fallback HTTP fetch se servito da web server senza bundle
    return fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} caricando ${url}`);
        return res.arrayBuffer();
      })
      .then((buf) => {
        const parsed = parseGLBBinary(buf);
        glbCache.set(cleanUrl, parsed);
        return parsed;
      });
  }

  function createDraftingGrid(sizeX, sizeZ, step, y = 0) {
    const lines = [];
    const hx = sizeX / 2, hz = sizeZ / 2;
    for (let x = -hx; x <= hx + 0.001; x += step) {
      lines.push(x, y, -hz, x, y, hz);
    }
    for (let z = -hz; z <= hz + 0.001; z += step) {
      lines.push(-hx, y, z, hx, y, z);
    }
    return new Float32Array(lines);
  }

  /* ------------------------------------------------------------------------
     SHADERS STUDIO BIM / CAD (CON SEZIONE 3D DINAMICA & EVIDENZIAZIONE ROSSO MORETTI)
     ------------------------------------------------------------------------ */
  const VERT_SOLID = `
    attribute vec3 aPos;
    attribute vec3 aNormal;
    uniform mat4 uProjView;
    uniform mat4 uModel;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec3 vLocalPos;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vLocalPos = aPos;
      vec3 rn = mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz) * aNormal;
      vNormal = length(rn) > 0.0001 ? normalize(rn) : vec3(0.0, 1.0, 0.0);
      gl_Position = uProjView * wp;
    }
  `;

  const FRAG_SOLID = `
    precision mediump float;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec3 vLocalPos;

    uniform vec3 uBaseColor;
    uniform float uAlpha;
    uniform int uMatId;
    uniform float uHighlight;
    uniform vec3 uCamPos;
    uniform int uClipActive;
    uniform float uClipZ;

    void main() {
      if (uClipActive == 1 && vWorldPos.z > uClipZ) {
        discard;
      }

      vec3 rawN = gl_FrontFacing ? vNormal : -vNormal;
      vec3 N = length(rawN) > 0.0001 ? normalize(rawN) : vec3(0.0, 1.0, 0.0);
      vec3 L1 = normalize(vec3(0.55, 0.80, 0.48));
      vec3 L2 = normalize(vec3(-0.62, 0.35, -0.52));
      vec3 vd = uCamPos - vWorldPos;
      vec3 V = length(vd) > 0.0001 ? normalize(vd) : vec3(0.0, 0.0, 1.0);
      vec3 hd = L1 + V;
      vec3 H = length(hd) > 0.0001 ? normalize(hd) : vec3(0.0, 1.0, 0.0);

      vec3 albedo = uBaseColor;

      // Micro-venatura procedurale legno lamellare / pietra / calcestruzzo
      if (uMatId == 2) {
        float lam = sin(vLocalPos.y * 46.0 + sin(vLocalPos.x * 3.0) * 1.2);
        albedo *= (0.95 + 0.05 * lam);
      } else if (uMatId == 4) {
        float crs = sin(vLocalPos.y * 24.0);
        albedo *= (0.96 + 0.04 * crs);
      } else if (uMatId == 6) {
        float cell = sin(vLocalPos.x * 40.0) * sin(vLocalPos.z * 40.0);
        albedo *= (0.96 + 0.04 * cell);
      }

      // Se stiamo vedendo la faccia interna tagliata dal piano di sezione, evidenzia il taglio!
      if (!gl_FrontFacing && uClipActive == 1) {
        albedo = mix(albedo, vec3(0.98, 0.26, 0.22), 0.35);
      }

      if (uHighlight > 0.01) {
        albedo = mix(albedo, vec3(0.98, 0.26, 0.22), uHighlight * 0.55);
      }

      float diff1 = max(dot(N, L1), 0.0);
      float diff2 = max(dot(N, L2), 0.0);
      float hemi = 0.5 + 0.5 * N.y;
      vec3 ambient = mix(vec3(0.76, 0.78, 0.81), vec3(1.0, 1.0, 1.0), hemi) * 0.58;

      float specPow = (uMatId == 3 || uMatId == 5) ? 44.0 : 16.0;
      float specStr = (uMatId == 3) ? 0.30 : (uMatId == 5 ? 0.38 : 0.06);
      float spec = pow(max(dot(N, H), 0.0), specPow) * specStr;

      vec3 color = albedo * (ambient + diff1 * 0.50 + diff2 * 0.18) + vec3(spec);
      gl_FragColor = vec4(color, max(uAlpha, uHighlight * 0.82));
    }
  `;

  const VERT_LINE = `
    attribute vec3 aPos;
    uniform mat4 uProjView;
    uniform mat4 uModel;
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = uProjView * wp;
    }
  `;

  const FRAG_LINE = `
    precision mediump float;
    varying vec3 vWorldPos;
    uniform vec4 uLineColor;
    uniform int uClipActive;
    uniform float uClipZ;
    void main() {
      if (uClipActive == 1 && vWorldPos.z > uClipZ) {
        discard;
      }
      gl_FragColor = uLineColor;
    }
  `;

  /* ------------------------------------------------------------------------
     CLASSE PRINCIPALE: BlenderGLBViewer
     ------------------------------------------------------------------------ */
  class BlenderGLBViewer {
    constructor(canvas, glbUrl, options = {}) {
      this.canvas = canvas;
      this.options = options;
      this.glbUrl = glbUrl;
      this.freePitch = options.freePitch !== false;

      this.yaw = options.yaw !== undefined ? options.yaw : 0.64;
      this.pitch = options.pitch !== undefined ? options.pitch : 0.36;
      this.distance = options.distance !== undefined ? options.distance : 7.8;
      this.targetYaw = this.yaw;
      this.targetPitch = this.pitch;
      this.targetDistance = this.distance;
      this.lookTarget = [0, 0.6, 0];

      this.autoRotate = options.autoRotate !== false;
      this.wireframe = false;
      this.explode = options.initialExplode || 0;
      this.targetExplode = this.explode;

      this.clipActive = false;
      this.clipRatio = 0.0; // [-1 .. +1] normalized across Z bounds

      this.hoveredPartId = null;
      this.selectedPartId = null;
      this.onPartClick = options.onPartClick || null;
      this.onPartHover = options.onPartHover || null;
      this.onSceneLoaded = options.onSceneLoaded || null;

      this.isDragging = false;
      this.pointerDownPos = [0, 0];
      this.lastX = 0;
      this.lastY = 0;
      this.isVisible = true;
      this.destroyed = false;
      this.gpuNodes = [];
      this.rawScene = null;

      if (options.managedInline) {
        this._registerInlinePool();
      }

      this._initContext();
      this._bindEvents();
      this._observeVisibility();
      this._resize();
      if (glbUrl) {
        this.loadModel(glbUrl);
      }
      this._animate = this._animate.bind(this);
      requestAnimationFrame(this._animate);
    }

    _registerInlinePool() {
      activeInlinePool.push(this);
      while (activeInlinePool.length > MAX_INLINE_CONTEXTS) {
        const oldest = activeInlinePool.shift();
        if (oldest && oldest !== this && !oldest.destroyed) {
          if (oldest.options.onEvict) oldest.options.onEvict();
          oldest.destroy();
        }
      }
    }

    _initContext() {
      const gl =
        this.canvas.getContext('webgl', { antialias: true, alpha: true }) ||
        this.canvas.getContext('experimental-webgl', { antialias: true, alpha: true });

      if (!gl) {
        this.gl = null;
        this.ctx2d = this.canvas.getContext('2d');
        return;
      }

      this.gl = gl;
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      this.progSolid = this._compileProgram(VERT_SOLID, FRAG_SOLID);
      this.progLine = this._compileProgram(VERT_LINE, FRAG_LINE);

      this.locSolid = {
        aPos: gl.getAttribLocation(this.progSolid, 'aPos'),
        aNormal: gl.getAttribLocation(this.progSolid, 'aNormal'),
        uProjView: gl.getUniformLocation(this.progSolid, 'uProjView'),
        uModel: gl.getUniformLocation(this.progSolid, 'uModel'),
        uBaseColor: gl.getUniformLocation(this.progSolid, 'uBaseColor'),
        uAlpha: gl.getUniformLocation(this.progSolid, 'uAlpha'),
        uMatId: gl.getUniformLocation(this.progSolid, 'uMatId'),
        uHighlight: gl.getUniformLocation(this.progSolid, 'uHighlight'),
        uCamPos: gl.getUniformLocation(this.progSolid, 'uCamPos'),
        uClipActive: gl.getUniformLocation(this.progSolid, 'uClipActive'),
        uClipZ: gl.getUniformLocation(this.progSolid, 'uClipZ')
      };

      this.locLine = {
        aPos: gl.getAttribLocation(this.progLine, 'aPos'),
        uProjView: gl.getUniformLocation(this.progLine, 'uProjView'),
        uModel: gl.getUniformLocation(this.progLine, 'uModel'),
        uLineColor: gl.getUniformLocation(this.progLine, 'uLineColor'),
        uClipActive: gl.getUniformLocation(this.progLine, 'uClipActive'),
        uClipZ: gl.getUniformLocation(this.progLine, 'uClipZ')
      };
    }

    _compileShader(type, src) {
      const gl = this.gl;
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error('GLSL Compile Error:', gl.getShaderInfoLog(sh));
      }
      return sh;
    }

    _compileProgram(vsSrc, fsSrc) {
      const gl = this.gl;
      const prog = gl.createProgram();
      gl.attachShader(prog, this._compileShader(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(prog, this._compileShader(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error('GLSL Link Error:', gl.getProgramInfoLog(prog));
      }
      return prog;
    }

    loadModel(glbUrl) {
      this.glbUrl = glbUrl;
      const reqUrl = glbUrl;
      return loadGLBScene(glbUrl)
        .then((scene) => {
          if (this.destroyed || this.glbUrl !== reqUrl) return;
          this._uploadSceneToGPU(scene);
          this._resize();
          if (this.onSceneLoaded) {
            this.onSceneLoaded(this.getPartsList(), scene);
          }
        })
        .catch((err) => {
          console.error('Errore caricamento modello 3D:', glbUrl, err);
          if (this.options.onError) this.options.onError(err);
        });
    }

    _uploadSceneToGPU(scene) {
      this.rawScene = scene;
      this.lookTarget = scene.center.slice();
      this.distance = scene.fitDistance;
      this.targetDistance = scene.fitDistance;
      this.hoveredPartId = null;
      this.selectedPartId = null;

      if (!this.gl) return;
      const gl = this.gl;

      this._freeGPUBuffers();

      this.gpuNodes = scene.nodes.map((n) => {
        const posBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, n.positions, gl.STATIC_DRAW);

        const normBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
        gl.bufferData(gl.ARRAY_BUFFER, n.normals, gl.STATIC_DRAW);

        const edgeBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, edgeBuf);
        gl.bufferData(gl.ARRAY_BUFFER, n.edges, gl.STATIC_DRAW);

        return {
          ...n,
          posBuf,
          normBuf,
          edgeBuf,
          vertCount: n.positions.length / 3,
          edgeCount: n.edges.length / 3
        };
      });

      this.gridBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.gridBuf);
      gl.bufferData(gl.ARRAY_BUFFER, scene.grid, gl.STATIC_DRAW);
      this.gridVertCount = scene.grid.length / 3;
    }

    _freeGPUBuffers() {
      const gl = this.gl;
      if (!gl) return;
      if (this.gpuNodes) {
        for (const n of this.gpuNodes) {
          gl.deleteBuffer(n.posBuf);
          gl.deleteBuffer(n.normBuf);
          gl.deleteBuffer(n.edgeBuf);
        }
      }
      if (this.gridBuf) {
        gl.deleteBuffer(this.gridBuf);
        this.gridBuf = null;
      }
      this.gpuNodes = [];
    }

    getPartsList() {
      if (!this.rawScene) return [];
      const seen = new Set();
      const out = [];
      for (const n of this.rawScene.nodes) {
        if (!seen.has(n.partId)) {
          seen.add(n.partId);
          out.push({
            partId: n.partId,
            partLabel: n.partLabel,
            prefabLink: n.prefabLink,
            matType: n.matType,
            color: n.color
          });
        }
      }
      return out;
    }

    setExplode(val01) {
      this.targetExplode = Math.max(0, Math.min(1, Number(val01) || 0));
    }

    setSectionClip(active, ratio = 0.0) {
      this.clipActive = Boolean(active);
      this.clipRatio = Math.max(-0.95, Math.min(0.95, Number(ratio) || 0));
    }

    setSelectedPart(partId) {
      this.selectedPartId = partId || null;
    }

    setWireframe(flag) {
      this.wireframe = Boolean(flag);
    }

    setAutoRotate(flag) {
      this.autoRotate = Boolean(flag);
    }

    setCameraPreset(preset) {
      const baseD = this.rawScene ? this.rawScene.fitDistance : 7.5;
      if (preset === 'plan') {
        this.targetYaw = 0.0;
        this.targetPitch = 1.42;
        this.targetDistance = baseD * 1.12;
      } else if (preset === 'elevation') {
        this.targetYaw = 0.0;
        this.targetPitch = 0.08;
        this.targetDistance = baseD * 0.96;
      } else if (preset === 'section') {
        this.targetYaw = Math.PI * 0.5;
        this.targetPitch = 0.12;
        this.targetDistance = baseD * 0.88;
      } else {
        this.targetYaw = 0.64;
        this.targetPitch = 0.36;
        this.targetDistance = baseD;
      }
    }

    resetView() {
      this.setCameraPreset('isometric');
      this.targetExplode = 0;
      this.wireframe = false;
      this.clipActive = false;
      this.selectedPartId = null;
    }

    pickPartAt(clientX, clientY) {
      if (!this.rawScene || !this.rawScene.nodes.length) return null;
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;

      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = 1 - ((clientY - rect.top) / rect.height) * 2;
      const { projView } = this._computeCamera();
      const invPV = mat4Invert(projView);
      if (!invPV) return null;

      const nearPt = unprojectPoint(ndcX, ndcY, -1, invPV);
      const farPt = unprojectPoint(ndcX, ndcY, 1, invPV);
      const dx = farPt[0] - nearPt[0], dy = farPt[1] - nearPt[1], dz = farPt[2] - nearPt[2];
      const len = Math.hypot(dx, dy, dz) || 1;
      const dir = [dx / len, dy / len, dz / len];

      let bestT = Infinity;
      let bestHit = null;

      for (const n of this.rawScene.nodes) {
        const ox = n.explode[0] * this.explode;
        const oy = n.explode[1] * this.explode;
        const oz = n.explode[2] * this.explode;
        const p = n.positions;

        for (let i = 0; i < p.length; i += 9) {
          const v0 = [p[i] + ox, p[i + 1] + oy, p[i + 2] + oz];
          const v1 = [p[i + 3] + ox, p[i + 4] + oy, p[i + 5] + oz];
          const v2 = [p[i + 6] + ox, p[i + 7] + oy, p[i + 8] + oz];
          const t = intersectRayTriangle(nearPt, dir, v0, v1, v2);
          if (t !== null && t < bestT) {
            bestT = t;
            bestHit = n;
          }
        }
      }

      return bestHit;
    }

    _observeVisibility() {
      this.isVisible = true;
    }

    _bindEvents() {
      const el = this.canvas;
      this._onPointerDown = (e) => {
        this.isDragging = true;
        this.pointerDownPos = [e.clientX, e.clientY];
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
      };

      this._onPointerMove = (e) => {
        if (this.isDragging) {
          const dx = e.clientX - this.lastX;
          const dy = e.clientY - this.lastY;
          this.lastX = e.clientX;
          this.lastY = e.clientY;
          this.targetYaw -= dx * 0.0085;
          const minP = this.freePitch ? -1.32 : 0.04;
          this.targetPitch = Math.max(minP, Math.min(1.46, this.targetPitch + dy * 0.0075));
          return;
        }
        if (this.onPartClick || this.onPartHover) {
          const hit = this.pickPartAt(e.clientX, e.clientY);
          const nextId = hit ? hit.partId : null;
          if (nextId !== this.hoveredPartId) {
            this.hoveredPartId = nextId;
            el.style.cursor = hit ? 'pointer' : 'grab';
            if (this.onPartHover) this.onPartHover(hit, e);
          }
        }
      };

      this._onPointerUp = (e) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        const moved = Math.hypot(e.clientX - this.pointerDownPos[0], e.clientY - this.pointerDownPos[1]);
        if (moved < 6 && this.onPartClick) {
          const hit = this.pickPartAt(e.clientX, e.clientY);
          if (hit) {
            this.selectedPartId = hit.partId;
            this.onPartClick(hit);
          }
        }
      };

      this._onWheel = (e) => {
        e.preventDefault();
        const base = this.rawScene ? this.rawScene.fitDistance : 7.5;
        this.targetDistance = Math.max(base * 0.38, Math.min(base * 2.4, this.targetDistance + e.deltaY * 0.0045));
      };

      this._onResize = () => this._resize();

      el.addEventListener('pointerdown', this._onPointerDown);
      el.addEventListener('pointermove', this._onPointerMove);
      el.addEventListener('pointerup', this._onPointerUp);
      el.addEventListener('pointercancel', () => { this.isDragging = false; });
      el.addEventListener('pointerleave', () => {
        if (this.hoveredPartId) {
          this.hoveredPartId = null;
          el.style.cursor = 'grab';
          if (this.onPartHover) this.onPartHover(null, null);
        }
      });
      el.addEventListener('wheel', this._onWheel, { passive: false });
      window.addEventListener('resize', this._onResize);
    }

    _resize() {
      if (this.destroyed) return;
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
    }

    _animate() {
      if (this.destroyed) return;
      if (this.isVisible && this.rawScene) {
        this._resize();
        if (this.autoRotate && !this.isDragging && !this.hoveredPartId) {
          this.targetYaw += 0.0024;
        }
        this.yaw += (this.targetYaw - this.yaw) * 0.12;
        this.pitch += (this.targetPitch - this.pitch) * 0.12;
        this.distance += (this.targetDistance - this.distance) * 0.14;
        this.explode += (this.targetExplode - this.explode) * 0.11;

        if (this.gl) {
          this._renderWebGL();
        } else if (this.ctx2d) {
          this._renderFallback2D();
        }
      }
      requestAnimationFrame(this._animate);
    }

    _renderFallback2D() {
      const ctx = this.ctx2d;
      const w = this.canvas.width, h = this.canvas.height;
      if (!ctx || !w || !h || !this.rawScene) return;
      ctx.clearRect(0, 0, w, h);
      const { projView } = this._computeCamera();
      ctx.lineWidth = 1.2;
      for (const n of this.rawScene.nodes) {
        const ox = n.explode[0] * this.explode, oy = n.explode[1] * this.explode, oz = n.explode[2] * this.explode;
        const e = n.edges;
        ctx.strokeStyle = (n.partId === this.hoveredPartId || n.partId === this.selectedPartId)
          ? '#FA4238'
          : `rgb(${Math.round(n.edgeColor[0] * 255)},${Math.round(n.edgeColor[1] * 255)},${Math.round(n.edgeColor[2] * 255)})`;
        ctx.beginPath();
        for (let i = 0; i < e.length; i += 6) {
          const x0 = e[i] + ox, y0 = e[i + 1] + oy, z0 = e[i + 2] + oz;
          const x1 = e[i + 3] + ox, y1 = e[i + 4] + oy, z1 = e[i + 5] + oz;
          const cw0 = projView[3] * x0 + projView[7] * y0 + projView[11] * z0 + projView[15];
          const cw1 = projView[3] * x1 + projView[7] * y1 + projView[11] * z1 + projView[15];
          if (cw0 <= 0.05 || cw1 <= 0.05) continue;
          const sx0 = ((projView[0] * x0 + projView[4] * y0 + projView[8] * z0 + projView[12]) / cw0 * 0.5 + 0.5) * w;
          const sy0 = (0.5 - (projView[1] * x0 + projView[5] * y0 + projView[9] * z0 + projView[13]) / cw0 * 0.5) * h;
          const sx1 = ((projView[0] * x1 + projView[4] * y1 + projView[8] * z1 + projView[12]) / cw1 * 0.5 + 0.5) * w;
          const sy1 = (0.5 - (projView[1] * x1 + projView[5] * y1 + projView[9] * z1 + projView[13]) / cw1 * 0.5) * h;
          ctx.moveTo(sx0, sy0);
          ctx.lineTo(sx1, sy1);
        }
        ctx.stroke();
      }
    }

    _computeCamera() {
      const cp = Math.cos(this.pitch);
      const effDist = this.distance + this.explode * 1.65;
      const center = [
        this.lookTarget[0],
        this.lookTarget[1] + this.explode * 0.35,
        this.lookTarget[2]
      ];
      const eye = [
        center[0] + Math.sin(this.yaw) * cp * effDist,
        center[1] + Math.sin(this.pitch) * effDist,
        center[2] + Math.cos(this.yaw) * cp * effDist
      ];
      const aspect = (this.canvas.width || 1) / (this.canvas.height || 1);
      const proj = mat4Perspective((36 * Math.PI) / 180, aspect, 0.15, 80.0);
      const view = mat4LookAt(eye, center, [0, 1, 0]);
      return { eye, projView: mat4Multiply(proj, view) };
    }

    _renderWebGL() {
      const gl = this.gl;
      if (!this.gpuNodes.length) return;

      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const { eye, projView } = this._computeCamera();
      const identity = mat4Identity();

      const b = this.rawScene.bounds;
      const clipZ = 0.5 * (b.minZ + b.maxZ) + this.clipRatio * 0.55 * (b.maxZ - b.minZ);
      const clipInt = this.clipActive ? 1 : 0;

      // 1. Griglia di riferimento CAD
      if (this.gridBuf) {
        gl.useProgram(this.progLine);
        gl.uniformMatrix4fv(this.locLine.uProjView, false, projView);
        gl.uniformMatrix4fv(this.locLine.uModel, false, identity);
        gl.uniform4f(this.locLine.uLineColor, 0.38, 0.35, 0.31, 0.22);
        gl.uniform1i(this.locLine.uClipActive, 0);
        gl.uniform1f(this.locLine.uClipZ, 999.0);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.gridBuf);
        gl.enableVertexAttribArray(this.locLine.aPos);
        gl.vertexAttribPointer(this.locLine.aPos, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.LINES, 0, this.gridVertCount);
      }

      const ordered = [...this.gpuNodes].sort((a, bNode) => bNode.alpha - a.alpha);

      // 2. Superfici solide ombreggiate
      if (!this.wireframe) {
        gl.useProgram(this.progSolid);
        gl.uniformMatrix4fv(this.locSolid.uProjView, false, projView);
        gl.uniform3fv(this.locSolid.uCamPos, eye);
        gl.uniform1i(this.locSolid.uClipActive, clipInt);
        gl.uniform1f(this.locSolid.uClipZ, clipZ);

        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1.0, 1.0);

        for (const n of ordered) {
          const hovered = n.partId === this.hoveredPartId;
          const selected = n.partId === this.selectedPartId;
          const hl = hovered ? 1.0 : (selected ? 0.68 : 0.0);

          if (n.alpha < 1.0 && hl < 0.1) gl.depthMask(false);

          const model = mat4Translation(
            n.explode[0] * this.explode,
            n.explode[1] * this.explode,
            n.explode[2] * this.explode
          );
          gl.uniformMatrix4fv(this.locSolid.uModel, false, model);
          gl.uniform3fv(this.locSolid.uBaseColor, n.color);
          gl.uniform1f(this.locSolid.uAlpha, n.alpha);
          gl.uniform1i(this.locSolid.uMatId, n.matId);
          gl.uniform1f(this.locSolid.uHighlight, hl);

          gl.bindBuffer(gl.ARRAY_BUFFER, n.posBuf);
          gl.enableVertexAttribArray(this.locSolid.aPos);
          gl.vertexAttribPointer(this.locSolid.aPos, 3, gl.FLOAT, false, 0, 0);

          gl.bindBuffer(gl.ARRAY_BUFFER, n.normBuf);
          gl.enableVertexAttribArray(this.locSolid.aNormal);
          gl.vertexAttribPointer(this.locSolid.aNormal, 3, gl.FLOAT, false, 0, 0);

          gl.drawArrays(gl.TRIANGLES, 0, n.vertCount);
          if (n.alpha < 1.0 && hl < 0.1) gl.depthMask(true);
        }

        gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.disableVertexAttribArray(this.locSolid.aNormal);
      }

      // 3. Spigoli architettonici nitidi (estratti dal modello Blender senza diagonali interne)
      gl.useProgram(this.progLine);
      gl.uniformMatrix4fv(this.locLine.uProjView, false, projView);
      gl.uniform1i(this.locLine.uClipActive, clipInt);
      gl.uniform1f(this.locLine.uClipZ, clipZ);

      for (const n of ordered) {
        if (!n.edgeCount) continue;
        const hovered = n.partId === this.hoveredPartId;
        const selected = n.partId === this.selectedPartId;
        const model = mat4Translation(
          n.explode[0] * this.explode,
          n.explode[1] * this.explode,
          n.explode[2] * this.explode
        );
        gl.uniformMatrix4fv(this.locLine.uModel, false, model);

        if (hovered || selected) {
          gl.uniform4f(this.locLine.uLineColor, 0.98, 0.26, 0.22, 1.0);
        } else if (this.wireframe) {
          gl.uniform4f(this.locLine.uLineColor, 0.18, 0.16, 0.14, 0.86);
        } else {
          gl.uniform4f(this.locLine.uLineColor, n.edgeColor[0], n.edgeColor[1], n.edgeColor[2], 0.46);
        }

        gl.bindBuffer(gl.ARRAY_BUFFER, n.edgeBuf);
        gl.enableVertexAttribArray(this.locLine.aPos);
        gl.vertexAttribPointer(this.locLine.aPos, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.LINES, 0, n.edgeCount);
      }
    }

    destroy() {
      if (this.destroyed) return;
      this.destroyed = true;
      if (this._io) this._io.disconnect();
      window.removeEventListener('resize', this._onResize);
      this._freeGPUBuffers();
      if (this.gl) {
        const ext = this.gl.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
        this.gl = null;
      }
      const idx = activeInlinePool.indexOf(this);
      if (idx !== -1) activeInlinePool.splice(idx, 1);
    }
  }

  global.MorettiArch3D = {
    BlenderGLBViewer,
    loadGLBScene
  };
})(window);
