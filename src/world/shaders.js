// GLSL for the whole book. Colours are display-referred on purpose: the pigments in
// palette.js are what reaches the screen, with no tone mapping in between.

export const AIR = /* glsl */ `
uniform float uTime;
uniform vec3 uFog;
uniform vec3 uTop;
uniform vec3 uSun;
uniform vec3 uSunDir;
uniform float uSunSize;
uniform float uFogStart;
uniform float uDensity;
uniform float uMist;
uniform sampler2D uNoise;

vec3 airColor(vec3 dir) {
    float up = smoothstep(0.02, 0.62, dir.y);
    vec3 c = mix(uFog, uTop, up);
    float toSun = max(dot(normalize(vec3(dir.x, max(dir.y, -0.02), dir.z)), uSunDir), 0.0);
    float halo = pow(toSun, 7.0) * 0.46 + pow(toSun, 48.0) * 0.42;
    float horizon = exp(-abs(dir.y - 0.03) * 5.5) * pow(toSun, 2.0) * 0.32;
    return mix(c, uSun, clamp((halo + horizon) * uSunSize, 0.0, 0.94));
}

// Distance fog measured from the near edge of the page, plus a low mist that
// drifts across the ground and pools in the distance.
float fogAmount(vec3 world) {
    float d = distance(world, cameraPosition) - uFogStart;
    float far = 1.0 - exp(-max(d, 0.0) * uDensity);
    float n = texture2D(uNoise, world.xz * 0.021 + vec2(uTime * 0.0045, uTime * 0.0012)).r * 0.6
            + texture2D(uNoise, world.xz * 0.057 - vec2(uTime * 0.0085, 0.0)).g * 0.4;
    float low = uMist * smoothstep(0.38, 0.68, n) * exp(-max(world.y, 0.0) * 1.25) * smoothstep(-1.0, 14.0, d);
    return 1.0 - (1.0 - far) * (1.0 - low);
}

vec3 throughAir(vec3 color, vec3 world, float keep) {
    vec3 dir = normalize(world - cameraPosition);
    return mix(color, airColor(dir), fogAmount(world) * keep);
}
`

const WATER = /* glsl */ `
uniform vec3 uWater;
vec3 waterColor(vec3 world, vec2 flow) {
    vec2 q = world.xz;
    float drift = texture2D(uNoise, q * vec2(0.05, 0.12) + vec2(uTime * 0.01, 0.0)).r;
    float bend = texture2D(uNoise, q * vec2(0.11, 0.2) - vec2(uTime * 0.012, 0.0)).g;
    // long engraved ripples, broken up by noise and sliding with the current
    float lines = q.y * 7.0 + bend * 5.0;
    float width = fwidth(lines);
    float stroke = 1.0 - smoothstep(0.06, 0.06 + width * 1.5, abs(fract(lines) - 0.5));
    float broken = smoothstep(0.5, 0.62, texture2D(uNoise, vec2(q.x * 0.16 - uTime * 0.03, floor(lines) * 0.137)).b);
    stroke *= broken * clamp(1.3 - width * 1.6, 0.0, 1.0);
    vec3 dir = normalize(world - cameraPosition);
    vec3 sky = airColor(normalize(vec3(dir.x, -dir.y * 0.6 + 0.04, dir.z)));
    float grazing = pow(1.0 - clamp(-dir.y, 0.0, 1.0), 2.0);
    vec3 c = mix(uWater * (0.8 + drift * 0.36), sky, 0.18 + grazing * 0.45);
    c = mix(c, c * 0.62, stroke * 0.5);
    float glint = 1.0 - smoothstep(0.05, 0.05 + width * 1.5, abs(fract(lines + 0.5) - 0.5));
    c += vec3(0.16, 0.14, 0.1) * glint * smoothstep(0.58, 0.7, drift) * clamp(1.3 - width * 1.6, 0.0, 1.0);
    return c;
}
`

const HASH = /* glsl */ `
float hash1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`

export const paperVertex = /* glsl */ `
attribute vec3 tint;
attribute float kind;
uniform float uSway;
uniform float uWave;
uniform float uTime;
varying vec3 vTint;
varying float vKind;
varying vec2 vUv;
varying vec3 vLocal;
varying vec3 vLocalN;
varying vec3 vWorld;
varying vec3 vWorldN;
void main() {
    vTint = tint;
    vKind = kind;
    vUv = uv;
    vLocal = position;
    vLocalN = normal;
    vec3 p = position;
    #ifdef USE_INSTANCING
        vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
        vWorldN = mat3(modelMatrix) * mat3(instanceMatrix) * normal;
        vLocal += instanceMatrix[3].xyz;
        vec3 root = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz;
    #else
        // flags and hanging cloth ripple away from their pole
        p.z += sin(p.x * 7.0 - uTime * 5.0) * uWave * abs(p.x);
        p.y += cos(p.x * 5.0 - uTime * 4.0) * uWave * abs(p.x) * 0.35;
        vec4 w = modelMatrix * vec4(p, 1.0);
        vWorldN = mat3(modelMatrix) * normal;
        vec3 root = modelMatrix[3].xyz;
    #endif
    float bend = uSway * position.y * position.y;
    w.x += (sin(uTime * 1.1 + root.x * 1.7 + root.z) + 0.4 * sin(uTime * 2.7 + root.x * 3.1)) * bend;
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
}
`

export const paperFragment = /* glsl */ `
${AIR}
${WATER}
${HASH}
uniform vec3 uKey;
uniform vec3 uShade;
uniform float uLit;
uniform float uHover;
uniform float uBlaze;
uniform sampler2D uMap;
varying vec3 vTint;
varying float vKind;
varying vec2 vUv;
varying vec3 vLocal;
varying vec3 vLocalN;
varying vec3 vWorld;
varying vec3 vWorldN;

// An ink line at every whole number of x, w wide, that fades out instead of aliasing.
float inkLine(float x, float w) {
    float f = abs(fract(x - 0.5) - 0.5);
    float a = fwidth(x);
    return (1.0 - smoothstep(w, w + a * 1.4, f)) * clamp(1.25 - a * 1.9, 0.0, 1.0);
}

void main() {
    float kind = floor(vKind + 0.001);
    float seed = fract(vKind + 0.001);
    vec3 ink = vec3(0.16, 0.125, 0.09);

    if (kind == 7.0) {
        gl_FragColor = vec4(throughAir(waterColor(vWorld, vUv), vWorld, 0.92), 1.0);
        return;
    }

    vec3 an = abs(normalize(vLocalN));
    vec2 p = an.y > 0.86 ? vLocal.xz : (an.x > 0.72 ? vLocal.zy : vLocal.xy);
    vec3 n = normalize(vWorldN);
    vec3 toEye = normalize(cameraPosition - vWorld);
    if (dot(n, toEye) < 0.0) n = -n;

    vec4 grain = texture2D(uNoise, p * 0.31 + seed);
    vec4 fine = texture2D(uNoise, p * 1.9);
    vec3 color = vTint;

    if (kind == 6.0) color = texture2D(uMap, vUv).rgb;

    // windows -----------------------------------------------------------------
    if (kind == 5.0 || kind == 9.0) {
        // kind 9 is a day in the ledger: seed holds how brightly it burns
        float on = kind == 9.0 ? max(smoothstep(0.02, 0.75, seed), uBlaze) : step(hash1(seed * 37.0 + 0.7), max(uLit, uBlaze));
        float flick = 0.88 + 0.12 * sin(uTime * (1.3 + seed * 3.0) + seed * 40.0);
        float bars = max(inkLine(vUv.x * 2.0, 0.07) * step(0.2, vUv.x) * step(vUv.x, 0.8), inkLine(vUv.y * 3.0, 0.06));
        float centre = 1.0 - distance(vUv, vec2(0.5, 0.4)) * 0.75;
        vec3 warm = mix(vec3(0.93, 0.55, 0.2), vec3(1.0, 0.86, 0.52), clamp(centre, 0.0, 1.0)) * vTint;
        vec3 dark = uShade * vec3(0.36, 0.4, 0.44);
        vec3 w = mix(dark, warm * flick * (1.0 + uBlaze * 0.15), on);
        w = mix(w, w * 0.42, bars * 0.7);
        gl_FragColor = vec4(throughAir(w, vWorld, mix(1.0, 0.62, on)), 1.0);
        return;
    }

    // printed detail ------------------------------------------------------------
    float print = 0.0;
    if (kind == 1.0) {               // coursed stone
        vec2 c = p / vec2(0.34, 0.15);
        float row = floor(c.y);
        c.x += row * 0.5 + hash1(row) * 0.3;
        print = max(inkLine(c.y, 0.035), inkLine(c.x, 0.02) * 0.8);
        color *= 0.9 + 0.2 * hash2(vec2(floor(c.x), row));
    } else if (kind == 2.0) {        // slates and tiles
        vec2 c = p / vec2(0.16, 0.13);
        float row = floor(c.y);
        c.x += row * 0.5;
        print = max(inkLine(c.y, 0.07), inkLine(c.x, 0.05) * 0.7);
        color *= (0.84 + 0.24 * hash2(vec2(floor(c.x), row))) * (0.9 + 0.16 * fract(c.y));
    } else if (kind == 3.0) {        // planks
        float c = p.x / 0.15;
        print = inkLine(c, 0.05);
        color *= 0.86 + 0.24 * hash1(floor(c) + 3.0);
    } else if (kind == 4.0) {        // foliage, dabbed on
        vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * p;
        float dab = texture2D(uNoise, p * 0.83 + seed).b * 0.5 + texture2D(uNoise, q * 0.31 - seed).a * 0.5;
        color *= 0.74 + 0.52 * smoothstep(0.36, 0.64, dab);
        print = smoothstep(0.62, 0.68, texture2D(uNoise, q * 1.7 + seed).r) * 0.4;
    }

    if (kind == 10.0) {              // the cut edges of many sheets
        float sheets = p.y * 34.0 + texture2D(uNoise, vec2(p.x * 0.05, p.y * 0.4)).r * 1.2;
        float sheet = floor(sheets);
        print = inkLine(sheets, 0.09) * (0.3 + 0.45 * hash1(sheet));
        color *= 0.99 + 0.14 * hash1(sheet + 7.0) - 0.16 * smoothstep(0.5, 0.75, texture2D(uNoise, vec2(p.x * 0.07, sheet * 0.173)).g);
        grain.r = mix(0.5, grain.r, 0.35);
    }

    // watercolour pooling and paper tooth
    color *= 0.86 + grain.r * 0.28;
    color = mix(color, color * vec3(1.05, 0.98, 0.9), grain.g);
    color *= 0.95 + fine.b * 0.1;

    // light ---------------------------------------------------------------------
    float key = clamp(dot(n, normalize(vec3(-0.5, 0.62, 0.6))) * 0.5 + 0.5, 0.0, 1.0);
    key = smoothstep(0.12, 0.92, key);
    if (kind == 6.0) key = 0.86;
    vec3 light = mix(uShade, uKey, key);
    float rim = pow(1.0 - abs(dot(n, toEye)), 3.0) * max(dot(-toEye, uSunDir), 0.0);
    if (kind != 6.0) light *= mix(0.7, 1.0, smoothstep(0.0, 0.7, vWorld.y));

    // engraving: strokes thicken as the tone falls, then cross
    if (kind != 6.0 && kind != 8.0 && kind != 10.0) {
        float tone = 1.0 - key;
        float wob = (grain.b - 0.5) * 1.6;
        float a = inkLine((p.x + p.y) * 12.0 + wob, tone * 0.24);
        float b = inkLine((p.x - p.y) * 12.0 + wob, max(tone - 0.42, 0.0) * 0.3);
        print = max(print, max(a * smoothstep(0.26, 0.6, tone), b) * 0.5);
    }
    color = mix(color, ink, clamp(print, 0.0, 1.0) * 0.52);
    color *= light;
    color += uSun * rim * 0.28 * float(kind != 6.0);
    color = mix(color, color * 1.18 + vec3(0.07, 0.045, 0.01), uHover);

    gl_FragColor = vec4(throughAir(color, vWorld, 1.0), 1.0);
}
`

// Lamplight for the things that take a shine: leather, gold, brass and polished wood.
// Worked out in linear light, unlike the paper, because these live by their highlights;
// the result goes back through the same air as everything else.
const LAMPLIGHT = /* glsl */ `
uniform vec3 uKey;
uniform vec3 uShade;
uniform float uShop;

vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }

// What a polished surface sees: the air above, the dark counter below.
vec3 around(vec3 dir, float rough) {
    vec3 sky = lin(airColor(normalize(vec3(dir.x, max(dir.y, 0.0), dir.z))));
    // in the shop, a tall window behind the reader and the warm ceiling
    float pane = smoothstep(0.15, 0.35, dir.y) * smoothstep(0.95, 0.7, dir.y) * smoothstep(0.1, 0.5, dir.z) * smoothstep(0.75, 0.45, abs(dir.x + 0.25));
    sky += uShop * (vec3(0.5, 0.5, 0.48) * pane + vec3(0.2, 0.135, 0.075) * smoothstep(-0.1, 0.8, dir.y));
    vec3 below = vec3(0.045, 0.024, 0.014);
    vec3 c = mix(below, sky, smoothstep(-0.25 - rough * 0.5, 0.25 + rough * 0.5, dir.y));
    return mix(c, lin(uFog) * 0.5, rough * 0.4);
}

float gloss(vec3 n, vec3 v, vec3 l, float rough) {
    vec3 h = normalize(v + l);
    float a = rough * rough;
    float nh = max(dot(n, h), 0.0);
    float q = nh * nh * (a * a - 1.0) + 1.0;
    float d = a * a / (3.1416 * q * q);
    float nl = max(dot(n, l), 0.0);
    float nv = max(dot(n, v), 0.05);
    float k = a * 0.5 + 0.02;
    return d * nl / (4.0 * mix(nl, 1.0, k) * mix(nv, 1.0, k));
}

vec3 lamplit(vec3 n, vec3 v, vec3 world, vec3 albedo, vec3 f0, float rough, float cavity, float open) {
    vec3 key = lin(uKey);
    vec3 shade = lin(uShade);
    float up = n.y * 0.5 + 0.5;
    vec3 diffuse = mix(shade * 0.7, key * mix(1.15, 0.75, uShop), up * up) * open;
    vec3 shine = vec3(0.0);
    vec3 sunDir = normalize(uSunDir + vec3(-0.15, 0.55, 0.0));
    vec3 sun = lin(uSun) * 1.9 * open * (1.0 - uShop * 0.35);
    diffuse += sun * max(dot(n, sunDir), 0.0) * 0.42;
    shine += sun * gloss(n, v, sunDir, rough);
    // a soft window of light over the reader's shoulder keeps the grain legible
    vec3 fill = normalize(vec3(-0.75, 0.42, 0.35));
    diffuse += key * max(dot(n, fill), 0.0) * 0.4 * open;
    shine += key * mix(0.85, 1.5, uShop) * gloss(n, v, fill, rough) * open;
    // two pendant lamps over the counter
    for (int i = 0; i < 2; i++) {
        vec3 to = (i == 0 ? vec3(-9.0, 8.5, -7.0) : vec3(15.0, 7.5, -5.0)) - world;
        float d2 = dot(to, to);
        vec3 l = to / sqrt(d2);
        vec3 lamp = vec3(1.0, 0.62, 0.28) * mix(20.0, 95.0, uShop) / (24.0 + d2) * open;
        diffuse += lamp * max(dot(n, l), 0.0) * 0.6;
        shine += lamp * gloss(n, v, l, rough);
    }
    float nv = max(dot(n, v), 0.0);
    vec3 fresnel = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - nv, 5.0);
    vec3 color = albedo * diffuse + shine * f0 * cavity + around(reflect(-v, n), rough) * fresnel * cavity * open;
    // highlights roll off instead of burning out to flat yellow
    color = mix(color, 1.0 - exp(-color * 1.35), smoothstep(0.12, 0.6, max(color.r, max(color.g, color.b))));
    return pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
}
`

// The counter, its brass and the drawers behind: polished wood, metal and matt cloth.
export const counterVertex = /* glsl */ `
#ifndef TOP
attribute vec3 tint;
attribute float kind;
#endif
varying vec3 vTint;
varying float vKind;
varying vec3 vWorld;
varying vec3 vWorldN;
void main() {
    #ifdef TOP
        vTint = vec3(1.0);
        vKind = 3.0;
    #else
        vTint = tint;
        vKind = kind;
    #endif
    #ifdef USE_INSTANCING
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
    #else
        vec4 w = modelMatrix * vec4(position, 1.0);
    #endif
    vWorld = w.xyz;
    vWorldN = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * w;
}
`

export const counterFragment = /* glsl */ `
${AIR}
${LAMPLIGHT}
${HASH}
uniform vec2 uBook;
varying vec3 vTint;
varying float vKind;
varying vec3 vWorld;
varying vec3 vWorldN;

// how far a point on the counter lies outside the book, moved sideways by the light
float offBook(vec2 p) {
    vec2 q = abs(p - vec2((uBook.x + 10.36) * 0.5, 0.0)) - vec2((10.36 - uBook.x) * 0.5, 6.8);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

void main() {
    vec3 v = normalize(cameraPosition - vWorld);
    vec3 n = normalize(vWorldN);
    float kind = floor(vKind + 0.001);
    float seed = fract(vKind + 0.001);
    vec3 albedo = lin(vTint);
    vec3 f0 = vec3(0.04);
    float rough = 0.85;
    float open = 1.0;
    float cavity = 1.0;

    if (kind == 8.0) {
        float tarnish = 0.6 * smoothstep(0.35, 0.7, texture2D(uNoise, vWorld.xz * 0.06 + vWorld.y * 0.1).r);
        albedo = vec3(0.05, 0.03, 0.01) * tarnish;
        f0 = mix(vec3(0.68, 0.44, 0.17), vec3(0.34, 0.21, 0.085), tarnish);
        rough = 0.24 + tarnish * 0.2;
        // the yardstick steps back once there is something to read above it
        if (vWorld.y < -1.7) {
            open = mix(0.07, 1.0, uShop);
            rough = mix(0.6, rough, uShop);
        }
    } else if (kind == 3.0) {
        #ifdef TOP
            // three wide boards, each cut from its own part of the tree
            float board = floor((vWorld.z + 1.5) / 9.5);
            float across = fract((vWorld.z + 1.5) / 9.5);
            vec2 q = vWorld.xz + vec2(hash1(board + 4.0) * 60.0, hash1(board) * 30.0);
            float seam = smoothstep(0.004, 0.0015, min(across, 1.0 - across));
        #else
            vec2 q = vec2(vWorld.x + seed * 50.0, vWorld.y * 1.4 + vWorld.z + seed * 30.0);
            float seam = 0.0;
        #endif
        float wander = texture2D(uNoise, q * vec2(0.011, 0.045)).r;
        float figure = texture2D(uNoise, q * vec2(0.02, 0.16) + wander * 0.5).g;
        float ring = q.y * 1.5 + wander * 11.0 + figure * 0.9;
        float turn = fract(ring);
        // each year fades in slowly and ends in a hard dark line
        float grain = 1.0 - turn * turn * smoothstep(1.0, 0.86, turn);
        float detail = clamp(1.5 - fwidth(ring) * 3.0, 0.0, 1.0);
        grain = mix(0.72, grain, detail);
        float fibre = texture2D(uNoise, q * vec2(0.035, 1.3)).a;
        // short dark pores, combed along the board
        float pores = smoothstep(0.56, 0.72, texture2D(uNoise, q * vec2(0.3, 5.3)).b) * clamp(1.3 - fwidth(q.y) * 14.0, 0.0, 1.0);
        vec3 dark = vec3(0.022, 0.0085, 0.0045);
        vec3 warm = vec3(0.088, 0.031, 0.0145);
        vec3 plank = mix(dark, warm, clamp(grain * 0.5 + figure * 0.3 + fibre * 0.45 - 0.22, 0.0, 1.0));
        plank *= 1.0 - pores * 0.5;
        #ifdef TOP
            albedo = plank;
            float hands = texture2D(uNoise, vWorld.xz * 0.034 + 0.4).a;
            rough = 0.27 + hands * 0.2 + pores * 0.12;
            n = normalize(n + vec3(0.0, 0.0, (grain - 0.5) * 0.012) + (texture2D(uNoise, vWorld.xz * 0.07).rgb - 0.5) * vec3(0.02, 0.0, 0.02));
            albedo *= 1.0 - seam * 0.85;
            // the book sits heavily, and its shadow leans away from the lamps
            float touch = 1.0 - 0.8 * exp(-max(offBook(vWorld.xz), 0.0) * 1.5);
            float fall = 1.0;
            for (int i = 1; i <= 4; i++) {
                float h = uBook.y * float(i) / 4.0;
                float d = offBook(vWorld.xz - vec2(0.16, 0.55) * h);
                fall = min(fall, 0.42 + 0.58 * smoothstep(-0.5, 0.35 + h * 0.5, d));
            }
            open = touch * fall;
        #else
            albedo = plank * lin(vTint) / vec3(0.102, 0.028, 0.011);
            rough = 0.4;
        #endif
        f0 = vec3(0.045);
    }
    #ifndef TOP
        // the drawers stand in the dark, picked out by the lamps
        if (vWorld.z < -14.0) open = 0.62 * smoothstep(-7.0, 1.5, vWorld.y) * mix(1.0, 0.45, smoothstep(3.0, 12.0, vWorld.y));
    #endif
    vec3 color = lamplit(n, v, vWorld, albedo, f0, rough, cavity, open);
    gl_FragColor = vec4(throughAir(color, vWorld, 1.0), 1.0);
}
`

// The binding.
export const leatherVertex = /* glsl */ `
attribute vec2 skin;
attribute float rub;
varying vec2 vUv;
varying vec2 vSkin;
varying float vRub;
varying vec3 vWorld;
varying vec3 vWorldN;
void main() {
    vUv = uv;
    vSkin = skin;
    vRub = rub;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vWorldN = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * w;
}
`

export const leatherFragment = /* glsl */ `
${AIR}
${LAMPLIGHT}
uniform sampler2D uGrain;
uniform sampler2D uArt;      // red gold leaf, green pressed blind
uniform sampler2D uDye;
uniform vec2 uArtSize;
uniform float uTexel;
varying vec2 vUv;
varying vec2 vSkin;
varying float vRub;
varying vec3 vWorld;
varying vec3 vWorldN;

float grainHeight(vec2 s) {
    // two layings of the same hide, so the eye never finds the repeat
    float swap = smoothstep(0.42, 0.58, texture2D(uNoise, s * 0.043).g);
    vec3 a = texture2D(uGrain, s * 0.36).rgb;
    vec3 b = texture2D(uGrain, mat2(0.8, 0.6, -0.6, 0.8) * s * 0.31 + 0.37).rgb;
    vec3 g = mix(a, b, swap);
    float crease = texture2D(uGrain, s * vec2(0.11, 0.075) + 0.2).b;
    return g.r * 0.78 + g.g * 0.12 + crease * 0.32;
}

float pressed(vec2 uv) {
    vec2 a = texture2D(uArt, uv, 1.0).rg;
    return max(a.r, a.g);
}

void main() {
    vec3 v = normalize(cameraPosition - vWorld);
    vec3 n = normalize(vWorldN);
    if (dot(n, v) < 0.0) n = -n;

    // directions on the surface in which the skin coordinates grow
    vec3 px = dFdx(vWorld);
    vec3 py = dFdy(vWorld);
    vec2 sx = dFdx(vSkin);
    vec2 sy = dFdy(vSkin);
    vec3 cx = cross(n, px);
    vec3 cy = cross(py, n);
    float area = dot(px, cy);
    vec3 gradU = (cy * sx.x + cx * sy.x) / area;
    vec3 gradV = (cy * sx.y + cx * sy.y) / area;

    vec4 broad = texture2D(uNoise, vSkin * 0.055 + 0.13);
    vec4 patchy = texture2D(uNoise, vSkin * 0.21);
    vec2 art = texture2D(uArt, vUv).rg;
    float tool = max(art.r, art.g);
    float worn = clamp(vRub * 0.35 * (0.35 + 0.9 * smoothstep(0.35, 0.7, patchy.b)), 0.0, 1.0);

    float h = grainHeight(vSkin);
    float e = 0.012;
    vec2 slope = vec2(grainHeight(vSkin + vec2(e, 0.0)) - h, grainHeight(vSkin + vec2(0.0, e)) - h) / e;
    slope *= 0.0085 * (1.0 - 0.72 * tool) * (1.0 - 0.45 * worn) * (0.7 + 0.6 * broad.b);
    float cavity = mix(1.0, smoothstep(0.1, 0.85, h), 0.6 * (1.0 - tool * 0.6));

    // the tools leave a rounded groove
    vec2 t = max(vec2(1.6 / uTexel), fwidth(vUv) * 0.75);
    vec2 press = vec2(pressed(vUv + vec2(t.x, 0.0)) - pressed(vUv - vec2(t.x, 0.0)), pressed(vUv + vec2(0.0, t.y)) - pressed(vUv - vec2(0.0, t.y)));
    slope -= press / (2.0 * t * uArtSize) * 0.016;

    // dye sinks unevenly, darkens in the valleys and wears back to tan
    vec3 dye = lin(texture2D(uDye, vUv).rgb) * (0.85 + 0.3 * smoothstep(0.3, 0.72, broad.r * 0.65 + patchy.r * 0.35));
    dye *= 0.62 + 0.45 * cavity;
    dye = mix(dye, vec3(0.27, 0.1, 0.045) * (0.45 + 0.65 * cavity), worn * 0.6);
    dye *= 1.0 - 0.45 * art.g;
    float rough = 0.36 + 0.16 * broad.a - 0.1 * worn - 0.08 * art.g;

    // leaf holds on the pebbles and breaks up in the valleys and where hands have been
    float hold = smoothstep(0.1, 0.42, h + 0.3 - worn * 0.5 - smoothstep(0.52, 0.8, patchy.a) * 0.12);
    float gold = art.r * mix(0.25, 1.0, hold);
    vec3 albedo = mix(dye, vec3(0.13, 0.075, 0.02), gold);
    vec3 f0 = mix(vec3(0.04), vec3(0.88, 0.62, 0.26), gold);
    rough = mix(rough, 0.36 + 0.12 * patchy.g, gold);

    vec3 bent = normalize(n - (gradU * slope.x + gradV * slope.y));
    float ground = mix(0.4, 1.0, smoothstep(-1.7, 0.6, vWorld.y));
    vec3 color = lamplit(bent, v, vWorld, albedo, f0, rough, cavity, ground);
    gl_FragColor = vec4(throughAir(color, vWorld, 1.0), 1.0);
}
`

// Mirror images. Each reflected point is slid along the eye ray onto the water, so
// reflections sit in the surface and boats and bridges cover them naturally.
export const reflectVertex = /* glsl */ `
attribute float kind;
uniform float uTime;
varying float vKind;
varying float vHeight;
varying vec3 vWorld;
void main() {
    vKind = kind;
    vec4 w = modelMatrix * vec4(position, 1.0);
    float h = max(w.y, 0.0);
    vHeight = h;
    w.x += sin(h * 10.0 + uTime * 1.7) * 0.022 * (0.6 + h) + sin(h * 23.0 - uTime * 2.3) * 0.01;
    vec3 mirror = vec3(w.x, -h, w.z);
    float k = cameraPosition.y / (cameraPosition.y + h + 0.0001);
    vec3 q = mix(cameraPosition, mirror, k);
    q.y = 0.055 + (mod(floor(kind + 0.001), 4.0) == 1.0 && kind > 4.0 ? 0.006 : 0.0);
    vWorld = q;
    gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
}
`

export const reflectFragment = /* glsl */ `
${AIR}
${WATER}
${HASH}
uniform float uLit;
uniform float uBlaze;
varying float vKind;
varying float vHeight;
varying vec3 vWorld;
void main() {
    vec3 water = waterColor(vWorld, vec2(0.0));
    float kind = floor(vKind + 0.001);
    float seed = fract(vKind + 0.001);
    float fade = exp(-vHeight * 0.2) * smoothstep(9.3, 7.4, abs(vWorld.x));
    vec3 c = mix(water, water * vec3(0.5, 0.5, 0.52), 0.8 * fade);
    float gap = smoothstep(0.42, 0.56, texture2D(uNoise, vec2(vWorld.x * 0.22, vWorld.z * 1.7 - uTime * 0.05)).r);
    if (kind == 5.0 || kind == 9.0) {
        float on = kind == 9.0 ? max(seed * 0.9, uBlaze) : step(hash1(seed * 37.0 + 0.7), max(uLit, uBlaze));
        c = mix(c, vec3(1.0, 0.72, 0.36), on * fade * 0.85);
    }
    c = mix(c, water, gap * 0.5);
    gl_FragColor = vec4(throughAir(c, vWorld, 0.92), 1.0);
}
`

export const domeVertex = /* glsl */ `
varying vec3 vDir;
void main() {
    vDir = position;
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = clip.xyww;
}
`

export const domeFragment = /* glsl */ `
${AIR}
uniform float uStars;
varying vec3 vDir;
void main() {
    vec3 dir = normalize(vDir);
    vec3 c = airColor(dir);
    vec2 uv = vec2(atan(dir.x, -dir.z), dir.y * 1.9);
    float a = texture2D(uNoise, uv * vec2(0.24, 0.62) + vec2(uTime * 0.0016, 0.0)).r;
    float b = texture2D(uNoise, uv * vec2(0.55, 1.5) - vec2(uTime * 0.003, 0.0)).g;
    float cloud = smoothstep(0.42, 0.72, a * 0.65 + b * 0.35);
    c = mix(c, mix(uFog * 1.1, uSun, 0.25), cloud * 0.3 * smoothstep(0.0, 0.2, dir.y));
    float sun = dot(dir, uSunDir);
    float disc = smoothstep(0.99915, 0.99945, sun) * 0.75;
    c = mix(c, mix(uSun, vec3(1.0), 0.35), disc * (1.0 - cloud * 0.5));
    vec2 cell = uv * 26.0;
    vec2 id = floor(cell);
    float r = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
    float star = step(0.93, r) * (1.0 - smoothstep(0.03, 0.09, length(fract(cell) - 0.5 + (r - 0.965) * 4.0)));
    star *= 0.6 + 0.4 * sin(uTime * (1.0 + r * 2.0) + r * 90.0);
    c += star * uStars * smoothstep(0.1, 0.4, dir.y) * (1.0 - cloud) * vec3(0.95, 0.9, 0.78);
    gl_FragColor = vec4(c, 1.0);
}
`
