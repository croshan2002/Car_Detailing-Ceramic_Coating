// Exact 3D models for specific cars. Add a GLB under public/models/cars and an entry here;
// that car then shows (and is customised) in the studio instead of the concept-car stand-in.
// Materials/nodes are matched by name, so each model says which of its own parts are what.
export const CAR_MODELS = {
  'Ferrari 458 Spider': {
    file: '/models/cars/ferrari-458-spider.glb',
    credit: 'Ferrari 458 by vicent091036, CC BY 4.0 (via three.js examples)',
    paint: ['Body_Color'], // materials that take the body colour
    glass: ['Glass_Gray'], // tinted by window film
    rims: ['metal_gray'], // wheel metal (rims, calipers' discs are separate nodes below)
    head: ['Projector_Glass'],
    tail: ['Taillight_Glass'],
    rimNodes: /^rim_/, // nodes whose material is recoloured by the rim choice
    forward: 1, // +1: car faces +Z; -1: faces -Z
  },
}

export const modelFor = (brand, model) => CAR_MODELS[`${brand.trim()} ${model.trim()}`] || null
