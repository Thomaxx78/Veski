/**
 * Extracts R46 train and station separately from the Alex Murias GLTF pack.
 * Outputs:
 *   public/models/r46_train.glb   — train only (3 cars visible in scene)
 *   public/models/r46_station.glb — station without train
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';

const BASE   = '/Users/thomasfilhol/Documents/veski/sources/modeles/station_r46';
const OUTDIR = '/Users/thomasfilhol/Documents/veski/public/models';

const gltf  = JSON.parse(readFileSync(join(BASE, 'scene.gltf'), 'utf8'));
const binIn = readFileSync(join(BASE, 'scene.bin'));

// Materials that belong to the R46 train
const TRAIN_MAT_NAMES = new Set([
  'DriverCabin','CabezaTren','LateralTren','TechoTren','PuertasLaterales',
  'BajosExterioresTren','AsientosInteriores','TechoInterior','SueloInterior',
  'LateralesInteriores','PuertaDelantera',
]);

// Black glass on the front cab ("CristalesFrontalesCabezaTren") is train
function isTrainMesh(mesh) {
  return mesh.primitives.some(p => {
    const mn = gltf.materials[p.material]?.name ?? '';
    if (TRAIN_MAT_NAMES.has(mn)) return true;
    if (mn === 'Black' && mesh.name.includes('Cristal')) return true;
    return false;
  });
}

// ── 1. Identify which meshes belong to train vs station ──────────────────────
const trainMeshSet   = new Set();
const stationMeshSet = new Set();
gltf.meshes.forEach((m, i) => {
  if (isTrainMesh(m)) trainMeshSet.add(i);
  else                stationMeshSet.add(i);
});
console.log(`Train meshes: ${trainMeshSet.size}  Station meshes: ${stationMeshSet.size}`);

// ── 2. Build parent map for the node tree ────────────────────────────────────
const parentOf = new Int32Array(gltf.nodes.length).fill(-1);
gltf.nodes.forEach((n, i) => {
  (n.children || []).forEach(c => { parentOf[c] = i; });
});

function ancestors(nodeIdx) {
  const result = new Set();
  let cur = parentOf[nodeIdx];
  while (cur !== -1) { result.add(cur); cur = parentOf[cur]; }
  return result;
}

// ── 3. Extract one GLTF document from a mesh set ─────────────────────────────
function extractGLTF(targetMeshSet, label) {
  // Nodes to keep = nodes with target mesh + all their ancestors
  const keepNodes = new Set();
  gltf.nodes.forEach((n, i) => {
    if (n.mesh !== undefined && targetMeshSet.has(n.mesh)) {
      keepNodes.add(i);
      for (const a of ancestors(i)) keepNodes.add(a);
    }
  });
  // Also include empty nodes that have kept children (already handled by ancestor pass)

  // Keep only the nodes that are in keepNodes
  const nodeOldToNew = new Map();
  const newNodes = [];
  gltf.nodes.forEach((n, oldIdx) => {
    if (!keepNodes.has(oldIdx)) return;
    nodeOldToNew.set(oldIdx, newNodes.length);
    newNodes.push(JSON.parse(JSON.stringify(n)));
  });

  // ── Collect used meshes ──────────────────────────────────────────────────
  const usedMeshOld = new Set();
  newNodes.forEach(n => { if (n.mesh !== undefined) usedMeshOld.add(n.mesh); });

  const meshOldToNew = new Map();
  const newMeshes = [];
  usedMeshOld.forEach(oldIdx => {
    meshOldToNew.set(oldIdx, newMeshes.length);
    newMeshes.push(JSON.parse(JSON.stringify(gltf.meshes[oldIdx])));
  });

  // ── Collect used materials ───────────────────────────────────────────────
  const usedMatOld = new Set();
  newMeshes.forEach(m => m.primitives.forEach(p => {
    if (p.material !== undefined) usedMatOld.add(p.material);
  }));
  const matOldToNew = new Map();
  const newMaterials = [];
  usedMatOld.forEach(oldIdx => {
    matOldToNew.set(oldIdx, newMaterials.length);
    newMaterials.push(JSON.parse(JSON.stringify(gltf.materials[oldIdx])));
  });

  // ── Collect used textures, images, samplers ──────────────────────────────
  const usedTexOld = new Set();
  newMaterials.forEach(m => {
    function scanTexInfo(ti) { if (ti && ti.index !== undefined) usedTexOld.add(ti.index); }
    if (m.pbrMetallicRoughness) {
      scanTexInfo(m.pbrMetallicRoughness.baseColorTexture);
      scanTexInfo(m.pbrMetallicRoughness.metallicRoughnessTexture);
    }
    scanTexInfo(m.normalTexture);
    scanTexInfo(m.occlusionTexture);
    scanTexInfo(m.emissiveTexture);
  });
  const texOldToNew = new Map();
  const newTextures = [];
  usedTexOld.forEach(oldIdx => {
    texOldToNew.set(oldIdx, newTextures.length);
    newTextures.push(JSON.parse(JSON.stringify(gltf.textures[oldIdx])));
  });

  const usedImgOld = new Set();
  newTextures.forEach(t => { if (t.source !== undefined) usedImgOld.add(t.source); });
  const imgOldToNew = new Map();
  const newImages = [];
  usedImgOld.forEach(oldIdx => {
    imgOldToNew.set(oldIdx, newImages.length);
    newImages.push(JSON.parse(JSON.stringify(gltf.images[oldIdx])));
  });

  const usedSamplerOld = new Set();
  newTextures.forEach(t => { if (t.sampler !== undefined) usedSamplerOld.add(t.sampler); });
  const samplerOldToNew = new Map();
  const newSamplers = [];
  usedSamplerOld.forEach(oldIdx => {
    samplerOldToNew.set(oldIdx, newSamplers.length);
    newSamplers.push(JSON.parse(JSON.stringify(gltf.samplers[oldIdx])));
  });

  // ── Collect used accessors ───────────────────────────────────────────────
  const usedAccOld = new Set();
  newMeshes.forEach(m => m.primitives.forEach(p => {
    if (p.indices !== undefined) usedAccOld.add(p.indices);
    Object.values(p.attributes || {}).forEach(a => usedAccOld.add(a));
    (p.targets || []).forEach(t => Object.values(t).forEach(a => usedAccOld.add(a)));
  }));
  const accOldToNew = new Map();
  const newAccessors = [];
  usedAccOld.forEach(oldIdx => {
    accOldToNew.set(oldIdx, newAccessors.length);
    newAccessors.push(JSON.parse(JSON.stringify(gltf.accessors[oldIdx])));
  });

  // ── Collect used bufferViews ─────────────────────────────────────────────
  const usedBVOld = new Set();
  newAccessors.forEach(a => { if (a.bufferView !== undefined) usedBVOld.add(a.bufferView); });
  // Also images that use bufferViews
  newImages.forEach(img => { if (img.bufferView !== undefined) usedBVOld.add(img.bufferView); });

  // Compute compact tight byte range for each geometry BV (skip images)
  // Only pack the bytes actually referenced by our accessors — avoids carrying
  // unused station-mesh data from monolithic shared buffer views.
  const COMP_SIZES = { 5120:1, 5121:1, 5122:2, 5123:2, 5125:4, 5126:4 };
  const NUM_COMPS  = { SCALAR:1, VEC2:2, VEC3:3, VEC4:4, MAT2:4, MAT3:9, MAT4:16 };
  // Map: origBV → { tightStart, tightEnd } (byte offsets WITHIN the buffer view, not global)
  const bvTight = new Map();
  newAccessors.forEach(a => {
    if (a.bufferView === undefined) return;
    const bv    = gltf.bufferViews[a.bufferView];
    const isImg = (bv.target === undefined && bv.byteStride === undefined &&
                   gltf.images?.some(img => img.bufferView === a.bufferView));
    if (isImg) return; // images are embedded separately; skip tight-range calc
    const stride    = bv.byteStride || (NUM_COMPS[a.type] * COMP_SIZES[a.componentType]);
    const elemBytes = NUM_COMPS[a.type] * COMP_SIZES[a.componentType];
    const accStart  = a.byteOffset ?? 0;
    const accEnd    = accStart + (a.count - 1) * stride + elemBytes;
    const prev = bvTight.get(a.bufferView);
    if (!prev) { bvTight.set(a.bufferView, { start: accStart, end: accEnd }); }
    else {
      prev.start = Math.min(prev.start, accStart);
      prev.end   = Math.max(prev.end,   accEnd);
    }
  });

  // Build new buffer by packing only used bufferViews contiguously
  // Accessor byteOffsets are rebased to the tight start of each BV.
  const bvOldToNew  = new Map();
  const bvOldOffset = new Map(); // origBV → tightStart used (to remap acc byteOffsets)
  const newBVs = [];
  const chunks = [];
  let newOffset = 0;

  // Sort by old offset for sequential reading (byteOffset may be undefined = 0 per GLTF spec)
  const sortedBVOld = [...usedBVOld].sort(
    (a, b) => (gltf.bufferViews[a].byteOffset ?? 0) - (gltf.bufferViews[b].byteOffset ?? 0)
  );
  sortedBVOld.forEach(oldIdx => {
    const bv       = gltf.bufferViews[oldIdx];
    const bvOffset = bv.byteOffset ?? 0;
    const tight    = bvTight.get(oldIdx);
    // For image BVs there's no tight range; include the full view
    const tStart   = tight ? tight.start : 0;
    const tEnd     = tight ? tight.end   : bv.byteLength;
    const slice    = binIn.slice(bvOffset + tStart, bvOffset + tEnd);
    // Pad to 4-byte alignment
    const padded = Buffer.alloc(Math.ceil(slice.length / 4) * 4);
    slice.copy(padded);
    chunks.push(padded);

    const newBV = JSON.parse(JSON.stringify(bv));
    newBV.buffer     = 0;
    newBV.byteOffset = newOffset;
    newBV.byteLength = slice.length;
    if (newBV.byteOffset === 0) delete newBV.byteOffset; // keep JSON clean (optional)
    bvOldToNew.set(oldIdx, newBVs.length);
    bvOldOffset.set(oldIdx, tStart); // remember rebase delta for accessor remapping
    newBVs.push(newBV);
    newOffset += padded.length;
  });
  // Restore byteOffset=0 entries we deleted (GLTF spec allows omitting 0, but be explicit)
  newBVs.forEach(bv => { if (bv.byteOffset === undefined) bv.byteOffset = 0; });

  const newBinBuffer = Buffer.concat(chunks);

  // ── Remap all indices ────────────────────────────────────────────────────
  // Nodes: remap mesh, children, skin (skip skins for now)
  newNodes.forEach(n => {
    if (n.mesh !== undefined)      n.mesh     = meshOldToNew.get(n.mesh);
    if (n.children)                n.children = n.children
      .filter(c => nodeOldToNew.has(c))
      .map(c => nodeOldToNew.get(c));
    delete n.skin; // drop skin refs
  });

  // Meshes: remap material, accessor indices
  newMeshes.forEach(m => m.primitives.forEach(p => {
    if (p.material !== undefined) p.material = matOldToNew.get(p.material);
    if (p.indices  !== undefined) p.indices  = accOldToNew.get(p.indices);
    if (p.attributes) {
      for (const [k, v] of Object.entries(p.attributes)) {
        p.attributes[k] = accOldToNew.get(v);
      }
    }
  }));

  // Materials: remap texture indices
  function remapTexInfo(ti) {
    if (ti && ti.index !== undefined) ti.index = texOldToNew.get(ti.index);
  }
  newMaterials.forEach(m => {
    if (m.pbrMetallicRoughness) {
      remapTexInfo(m.pbrMetallicRoughness.baseColorTexture);
      remapTexInfo(m.pbrMetallicRoughness.metallicRoughnessTexture);
    }
    remapTexInfo(m.normalTexture);
    remapTexInfo(m.occlusionTexture);
    remapTexInfo(m.emissiveTexture);
  });

  // Textures: remap source (image) and sampler
  newTextures.forEach(t => {
    if (t.source  !== undefined) t.source  = imgOldToNew.get(t.source);
    if (t.sampler !== undefined) t.sampler = samplerOldToNew.get(t.sampler);
  });

  // Images: remap bufferView, convert URI to relative
  newImages.forEach(img => {
    if (img.bufferView !== undefined) img.bufferView = bvOldToNew.get(img.bufferView);
    // Keep uri as-is — will be embedded below
  });

  // Accessors: remap bufferView and rebase byteOffset relative to the tight BV start
  // Note: a.bufferView is still the OLD BV index here — remap it last
  newAccessors.forEach(a => {
    if (a.bufferView === undefined) return;
    const oldBVIdx   = a.bufferView;
    const tightStart = bvOldOffset.get(oldBVIdx) ?? 0;
    a.byteOffset = (a.byteOffset ?? 0) - tightStart;
    if (a.byteOffset === 0) delete a.byteOffset;
    a.bufferView = bvOldToNew.get(oldBVIdx);
  });

  // ── Build scene with only kept root nodes ────────────────────────────────
  const originalRootNodes = gltf.scenes[gltf.scene ?? 0].nodes || [];
  const newRootNodes = originalRootNodes
    .filter(n => nodeOldToNew.has(n))
    .map(n => nodeOldToNew.get(n));

  // ── Embed external textures into buffer ──────────────────────────────────
  const extraChunks = [];
  newImages.forEach((img, i) => {
    if (img.uri && !img.uri.startsWith('data:')) {
      const texPath = join(BASE, img.uri);
      let texData;
      try { texData = readFileSync(texPath); }
      catch(e) { console.warn('  Missing texture:', img.uri); return; }
      const padded = Buffer.alloc(Math.ceil(texData.length / 4) * 4);
      texData.copy(padded);
      img.mimeType = img.uri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
      img.bufferView = newBVs.length;
      delete img.uri;
      newBVs.push({ buffer: 0, byteOffset: newOffset, byteLength: texData.length });
      extraChunks.push(padded);
      newOffset += padded.length;
    }
  });

  const finalBin = Buffer.concat([newBinBuffer, ...extraChunks]);

  // ── Assemble output GLTF JSON ─────────────────────────────────────────────
  const outGltf = {
    asset: { ...gltf.asset, generator: 'veski-extract' },
    scene: 0,
    scenes: [{ nodes: newRootNodes }],
    nodes:       newNodes,
    meshes:      newMeshes,
    materials:   newMaterials,
    accessors:   newAccessors,
    bufferViews: newBVs,
    buffers:     [{ byteLength: finalBin.length }],
    textures:    newTextures.length  ? newTextures  : undefined,
    images:      newImages.length    ? newImages    : undefined,
    samplers:    newSamplers.length  ? newSamplers  : undefined,
  };
  // Remove undefined keys
  Object.keys(outGltf).forEach(k => { if (outGltf[k] === undefined) delete outGltf[k]; });

  // ── Pack as GLB ───────────────────────────────────────────────────────────
  const jsonStr     = JSON.stringify(outGltf);
  const jsonBytes   = Buffer.from(jsonStr, 'utf8');
  const jsonPad     = Math.ceil(jsonBytes.length / 4) * 4;
  const jsonBuf     = Buffer.alloc(jsonPad, 0x20); // pad with spaces (0x20)
  jsonBytes.copy(jsonBuf);

  const binPad = Math.ceil(finalBin.length / 4) * 4;
  const binBuf = Buffer.alloc(binPad, 0x00);
  finalBin.copy(binBuf);

  const totalLen = 12 + 8 + jsonPad + 8 + binPad;
  const header   = Buffer.alloc(12);
  header.writeUInt32LE(0x46546C67, 0); // 'glTF'
  header.writeUInt32LE(2,          4);
  header.writeUInt32LE(totalLen,   8);

  const jsonChunk = Buffer.alloc(8);
  jsonChunk.writeUInt32LE(jsonPad,      0);
  jsonChunk.writeUInt32LE(0x4E4F534A,   4); // 'JSON'

  const binChunk = Buffer.alloc(8);
  binChunk.writeUInt32LE(binPad,     0);
  binChunk.writeUInt32LE(0x004E4942, 4); // 'BIN\0'

  const glb = Buffer.concat([header, jsonChunk, jsonBuf, binChunk, binBuf]);
  const outPath = join(OUTDIR, `r46_${label}.glb`);
  writeFileSync(outPath, glb);

  const tri = newAccessors.reduce((s, a) => {
    // count triangles from non-attribute accessors (indices)
    return s;
  }, 0);

  console.log(`✓ ${label}: ${(glb.length / 1e6).toFixed(1)} MB  nodes:${newNodes.length}  meshes:${newMeshes.length}  mats:${newMaterials.length}  images:${newImages.length}`);
}

// ── Run ────────────────────────────────────────────────────────────────────
extractGLTF(trainMeshSet,   'train');
extractGLTF(stationMeshSet, 'station');
console.log('Done.');
