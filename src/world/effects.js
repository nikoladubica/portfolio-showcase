import {
    AdditiveBlending, BufferAttribute, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh,
    PlaneGeometry, ShaderMaterial, Vector3,
} from "three"
import { AIR } from "./shaders"
import { AUTUMN } from "./palette"
import { seeded } from "./random"

const quad = () => {
    const plane = new PlaneGeometry(1, 1)
    const g = new InstancedBufferGeometry()
    g.setAttribute("position", plane.attributes.position)
    g.setAttribute("uv", plane.attributes.uv)
    g.setIndex(plane.index)
    return g
}

const attribute = (g, name, size, rows) =>
    g.setAttribute(name, new InstancedBufferAttribute(new Float32Array(rows.flat()), size))

const field = (geometry, count, air, extra, vertexShader, fragmentShader, options = {}) => {
    geometry.instanceCount = count
    const material = new ShaderMaterial({
        uniforms: { ...air, ...extra },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        ...options,
    })
    const mesh = new Mesh(geometry, material)
    mesh.frustumCulled = false
    return mesh
}

// Soft halos where lamplight meets fog. items: [x, y, z, size, color, strength]
export const glows = (air, items) => {
    const g = quad()
    attribute(g, "iPos", 4, items.map(([x, y, z, s]) => [x, y, z, s]))
    attribute(g, "iTint", 4, items.map(([, , , , color = "#ffb45c", k = 0.5]) => [...new Color(color).toArray(), k]))
    const mesh = field(g, items.length, air, { uPower: { value: 1 } }, /* glsl */ `
        attribute vec4 iPos;
        attribute vec4 iTint;
        varying vec2 vUv;
        varying vec4 vGlow;
        uniform float uTime;
        uniform float uOpen;
        uniform float uPower;
        void main() {
            vUv = uv * 2.0 - 1.0;
            float flick = 0.9 + 0.1 * sin(uTime * 2.3 + iPos.x * 13.0) * sin(uTime * 5.1 + iPos.z * 7.0);
            vGlow = vec4(iTint.rgb, iTint.a * flick * uOpen * uPower);
            vec4 mv = modelViewMatrix * vec4(iPos.xyz, 1.0);
            mv.xy += position.xy * iPos.w;
            mv.z += 0.12 + iPos.w * 0.3;
            gl_Position = projectionMatrix * mv;
        }
    `, /* glsl */ `
        varying vec2 vUv;
        varying vec4 vGlow;
        void main() {
            float d = length(vUv);
            float a = pow(max(1.0 - d, 0.0), 2.4) * 0.75 + pow(max(1.0 - d, 0.0), 9.0) * 0.7;
            gl_FragColor = vec4(vGlow.rgb * a * vGlow.a, 1.0);
        }
    `, { blending: AdditiveBlending })
    mesh.renderOrder = 6
    return mesh
}

// Chimney smoke. sources: [x, y, z, strength]
export const smoke = (air, sources, puffs = 9, color = "#e9e2d2") => {
    const g = quad()
    const rows = []
    sources.forEach(([x, y, z, k = 1], s) => {
        for (let i = 0; i < puffs; i++) rows.push([x, y, z, i / puffs + s * 0.137, k])
    })
    attribute(g, "iPos", 3, rows.map((r) => r.slice(0, 3)))
    attribute(g, "iSeed", 2, rows.map((r) => r.slice(3)))
    const mesh = field(g, rows.length, air, { uTint: { value: new Color(color) }, uPuff: { value: 0 } }, /* glsl */ `
        attribute vec3 iPos;
        attribute vec2 iSeed;
        varying vec2 vUv;
        varying float vLife;
        varying vec3 vWorld;
        varying float vSeed;
        uniform float uTime;
        uniform float uPuff;
        void main() {
            float t = fract(uTime * 0.075 + iSeed.x);
            vLife = t;
            vSeed = iSeed.x;
            vUv = uv;
            vec3 p = iPos;
            float rise = t * (1.7 + uPuff * 1.2) * iSeed.y;
            p.y += rise;
            p.x += t * t * 0.95 + sin(uTime * 0.6 + iSeed.x * 20.0 + t * 5.0) * 0.1 * t;
            vWorld = (modelMatrix * vec4(p, 1.0)).xyz;
            vec4 mv = viewMatrix * vec4(vWorld, 1.0);
            mv.xy += position.xy * (0.14 + t * (0.75 + uPuff)) * iSeed.y;
            gl_Position = projectionMatrix * mv;
        }
    `, /* glsl */ `
        ${AIR}
        uniform vec3 uTint;
        uniform vec3 uKey;
        uniform float uOpen;
        varying vec2 vUv;
        varying float vLife;
        varying vec3 vWorld;
        varying float vSeed;
        void main() {
            float d = length(vUv - 0.5) * 2.0;
            float n = texture2D(uNoise, vUv * 0.35 + vSeed * 3.0).r;
            float a = smoothstep(1.0, 0.15, d + (n - 0.5) * 0.9) * smoothstep(0.0, 0.12, vLife) * pow(1.0 - vLife, 1.4);
            vec3 c = mix(uTint * uKey, airColor(normalize(vWorld - cameraPosition)), 0.35 + vLife * 0.35);
            gl_FragColor = vec4(c, a * 0.6 * uOpen);
        }
    `)
    mesh.renderOrder = 5
    return mesh
}

// Banks of fog standing between the paper layers and sliding past each other.
// banks: [x, y, z, width, height, alpha]
export const mist = (air, banks, reach = 13) => {
    const g = quad()
    attribute(g, "iPos", 3, banks.map((r) => r.slice(0, 3)))
    attribute(g, "iSize", 3, banks.map((r) => r.slice(3, 6)))
    const mesh = field(g, banks.length, air, {}, /* glsl */ `
        attribute vec3 iPos;
        attribute vec3 iSize;
        varying vec2 vUv;
        varying vec3 vWorld;
        varying float vAlpha;
        varying float vSeed;
        uniform float uTime;
        void main() {
            float span = ${(reach * 2).toFixed(1)};
            float speed = 0.1 + fract(iPos.z * 3.7) * 0.16;
            float x = mod(iPos.x + uTime * speed + span * 0.5, span) - span * 0.5;
            float edge = smoothstep(span * 0.5, span * 0.5 - 3.5, abs(x));
            vAlpha = iSize.z * edge;
            vSeed = iPos.x * 0.37 + iPos.z;
            vUv = uv;
            vec3 p = vec3(x + position.x * iSize.x, iPos.y + (position.y + 0.5) * iSize.y, iPos.z);
            vec4 w = modelMatrix * vec4(p, 1.0);
            vWorld = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
        }
    `, /* glsl */ `
        ${AIR}
        varying vec2 vUv;
        varying vec3 vWorld;
        varying float vAlpha;
        varying float vSeed;
        uniform float uOpen;
        void main() {
            vec2 q = (vUv - 0.5) * 2.0;
            float body = (1.0 - smoothstep(0.35, 1.0, abs(q.x))) * (1.0 - smoothstep(0.05, 1.0, vUv.y)) * smoothstep(0.0, 0.14, vUv.y);
            float n = texture2D(uNoise, vec2(vUv.x * 0.34 + vSeed, vUv.y * 0.2 + vSeed) + vec2(uTime * 0.006, 0.0)).r;
            float m = texture2D(uNoise, vec2(vUv.x * 0.8 - uTime * 0.01, vUv.y * 0.42 + vSeed)).g;
            float a = body * smoothstep(0.24, 0.64, n * 0.6 + m * 0.4) * vAlpha;
            vec3 dir = normalize(vWorld - cameraPosition);
            gl_FragColor = vec4(mix(airColor(dir), vec3(1.0), 0.09), a * mix(0.4, 1.0, uOpen));
        }
    `)
    mesh.renderOrder = 4
    return mesh
}

// Contact shadows. pools: [x, z, turn, offsetX, offsetZ, width, depth]
export const shadows = (air, pools) => {
    const g = quad()
    attribute(g, "iPlace", 3, pools.map((p) => p.slice(0, 3)))
    attribute(g, "iArea", 4, pools.map((p) => p.slice(3)))
    const mesh = field(g, pools.length, air, {}, /* glsl */ `
        attribute vec3 iPlace;
        attribute vec4 iArea;
        varying vec2 vUv;
        varying vec3 vWorld;
        void main() {
            vUv = uv * 2.0 - 1.0;
            vec2 p = iArea.xy + position.xy * iArea.zw;
            float s = sin(iPlace.z), c = cos(iPlace.z);
            vec4 w = modelMatrix * vec4(iPlace.x + p.x * c + p.y * s, 0.022, iPlace.y - p.x * s + p.y * c, 1.0);
            vWorld = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
        }
    `, /* glsl */ `
        ${AIR}
        uniform float uOpen;
        varying vec2 vUv;
        varying vec3 vWorld;
        void main() {
            vec2 e = smoothstep(vec2(1.0), vec2(0.35), abs(vUv));
            float a = e.x * e.y * 0.42 * uOpen * (1.0 - fogAmount(vWorld));
            gl_FragColor = vec4(0.13, 0.1, 0.09, a);
        }
    `)
    mesh.renderOrder = 2
    return mesh
}

// Leaves on the wind, all animated on the GPU
export const leaves = (air, count, { box = [13, 9, 9], centre = [0, 0, 0], size = 0.17, seed = 5 } = {}) => {
    const random = seeded(seed)
    const g = new InstancedBufferGeometry()
    // a folded leaf: two halves meeting on the midrib, and a stalk
    g.setAttribute("position", new BufferAttribute(new Float32Array([
        0, -0.62, 0, -0.38, -0.05, 0.13, 0, 0.6, 0,
        0, -0.62, 0, 0, 0.6, 0, 0.38, -0.05, 0.13,
        -0.02, -0.9, 0, 0.02, -0.9, 0, 0, -0.55, 0,
    ]), 3))
    const rows = Array.from({ length: count }, () => [random(), random(), random(), random()])
    attribute(g, "iSeed", 4, rows)
    attribute(g, "iTint", 3, rows.map(() => new Color(AUTUMN[Math.floor(random() * AUTUMN.length)]).toArray()))
    const mesh = field(g, count, air, {
        uBox: { value: new Vector3(...box) },
        uCentre: { value: new Vector3(...centre) },
        uSize: { value: size },
        uGust: { value: 0 },
    }, /* glsl */ `
        attribute vec4 iSeed;
        attribute vec3 iTint;
        varying vec3 vTint;
        varying vec3 vWorld;
        varying float vLight;
        varying float vFade;
        uniform float uTime;
        uniform vec3 uBox;
        uniform vec3 uCentre;
        uniform float uSize;
        uniform float uGust;
        mat3 turn(vec3 a, float t) {
            float s = sin(t), c = cos(t), o = 1.0 - c;
            return mat3(o*a.x*a.x+c, o*a.x*a.y+a.z*s, o*a.z*a.x-a.y*s,
                        o*a.x*a.y-a.z*s, o*a.y*a.y+c, o*a.y*a.z+a.x*s,
                        o*a.z*a.x+a.y*s, o*a.y*a.z-a.x*s, o*a.z*a.z+c);
        }
        void main() {
            float pace = 0.55 + iSeed.w * 0.5;
            float fall = fract(iSeed.y + uTime * 0.045 * pace);
            float y = (1.0 - fall) * uBox.y;
            float x = mod(iSeed.x * uBox.x * 2.0 + uTime * (0.35 + uGust) * pace + sin(uTime * 0.8 * pace + iSeed.z * 30.0) * 0.7, uBox.x * 2.0) - uBox.x;
            float z = (iSeed.z * 2.0 - 1.0) * uBox.z + cos(uTime * 0.6 * pace + iSeed.x * 30.0) * 0.6;
            vec3 centre = uCentre + vec3(x, y, z);
            mat3 r = turn(normalize(iSeed.xyz - 0.5 + 0.01), uTime * (1.1 + iSeed.w * 1.6) + iSeed.x * 60.0);
            vec3 p = r * (position * uSize * (0.65 + iSeed.w * 0.7));
            vLight = 0.72 + 0.34 * abs((r * vec3(0.0, 0.0, 1.0)).y);
            vFade = smoothstep(0.0, 0.05, fall) * smoothstep(1.0, 0.95, fall) * smoothstep(uBox.x, uBox.x - 1.5, abs(x));
            vTint = iTint;
            vec4 w = modelMatrix * vec4(centre + p * vFade, 1.0);
            vWorld = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
        }
    `, /* glsl */ `
        ${AIR}
        varying vec3 vTint;
        varying vec3 vWorld;
        varying float vLight;
        uniform vec3 uKey;
        void main() {
            gl_FragColor = vec4(throughAir(vTint * vLight * uKey, vWorld, 0.8), 1.0);
        }
    `, { transparent: false, depthWrite: true })
    return mesh
}

// Birds. flocks: [x, y, z, radius, count, speed]
export const birds = (air, flocks, { color = "#2f2a26", size = 0.2, seed = 9 } = {}) => {
    const random = seeded(seed)
    const g = new InstancedBufferGeometry()
    // body and two swept wings; x is the wing axis, the shader flaps it
    g.setAttribute("position", new BufferAttribute(new Float32Array([
        0, 0, 0.5, 0.07, 0, -0.1, -0.07, 0, -0.1,
        0, 0, -0.55, 0.07, 0, -0.1, -0.07, 0, -0.1,
        0, 0, 0.18, 0.5, 0, 0.02, 0, 0, -0.18,
        0.5, 0, 0.02, 1.0, 0, -0.26, 0.42, 0, -0.16,
        0, 0, 0.18, -0.5, 0, 0.02, 0, 0, -0.18,
        -0.5, 0, 0.02, -1.0, 0, -0.26, -0.42, 0, -0.16,
    ]), 3))
    const rows = []
    for (const [x, y, z, radius, count, speed] of flocks) {
        const start = random() * 6
        for (let i = 0; i < count; i++) rows.push([[x, y + (random() - 0.5) * 0.9, z, radius * (0.75 + random() * 0.5)], [start + i * 0.17 + random() * 0.2, speed, random(), 0.8 + random() * 0.4]])
    }
    attribute(g, "iOrbit", 4, rows.map((r) => r[0]))
    attribute(g, "iSeed", 4, rows.map((r) => r[1]))
    return field(g, rows.length, air, { uTint: { value: new Color(color) }, uSize: { value: size }, uScatter: { value: 0 } }, /* glsl */ `
        attribute vec4 iOrbit;
        attribute vec4 iSeed;
        varying vec3 vWorld;
        varying float vLight;
        uniform float uTime;
        uniform float uSize;
        uniform float uScatter;
        uniform float uOpen;
        void main() {
            float t = iSeed.x + uTime * iSeed.y;
            float r = iOrbit.w * (1.0 + uScatter * (1.2 + iSeed.z));
            vec3 c = iOrbit.xyz + vec3(cos(t) * r, sin(t * 1.7 + iSeed.z * 6.0) * 0.25 + uScatter * (1.0 + iSeed.z * 1.6), sin(t) * r * 0.45);
            vec3 fwd = normalize(vec3(-sin(t), 0.0, cos(t) * 0.45)) * sign(iSeed.y);
            vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
            float glide = smoothstep(-0.2, 0.5, sin(uTime * 0.7 + iSeed.z * 20.0) + uScatter);
            float flap = sin(uTime * (9.0 + iSeed.z * 3.0) + iSeed.x * 9.0) * mix(0.12, 0.75, glide);
            float ax = abs(position.x);
            vec3 p = side * position.x * cos(flap * ax) + vec3(0.0, 1.0, 0.0) * (ax * flap) + fwd * position.z;
            vLight = 0.8 + 0.3 * flap;
            vec4 w = modelMatrix * vec4(c + p * uSize * iSeed.w * uOpen, 1.0);
            vWorld = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
        }
    `, /* glsl */ `
        ${AIR}
        uniform vec3 uTint;
        uniform vec3 uKey;
        varying vec3 vWorld;
        varying float vLight;
        void main() { gl_FragColor = vec4(throughAir(uTint * vLight * uKey, vWorld, 0.85), 1.0); }
    `, { transparent: false, depthWrite: true })
}

// The sweep of a lighthouse lamp: a long soft wedge, origin at the lamp, along +x
export const beam = (air, length, spread) => {
    const g = new InstancedBufferGeometry()
    const pos = []
    const uv = []
    for (const [y0, z0] of [[1, 0], [0, 1]]) {
        const p = [[0, -0.06, 0], [length, -spread, 1], [length, spread, 1], [0, 0.06, 0]]
        for (const i of [0, 1, 2, 0, 2, 3]) {
            const [x, s, e] = p[i]
            pos.push(x, s * y0, s * z0)
            uv.push(e, i === 0 || i === 1 ? 0 : 1)
        }
    }
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3))
    g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2))
    const mesh = field(g, 1, air, {}, /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `, /* glsl */ `
        varying vec2 vUv;
        uniform float uOpen;
        void main() {
            float a = pow(1.0 - vUv.x, 1.6) * smoothstep(0.0, 0.5, vUv.y) * smoothstep(1.0, 0.5, vUv.y);
            gl_FragColor = vec4(vec3(1.0, 0.86, 0.58) * a * 0.34 * uOpen, 1.0);
        }
    `, { blending: AdditiveBlending })
    mesh.renderOrder = 6
    return mesh
}
