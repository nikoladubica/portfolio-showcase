import { AlwaysStencilFunc, Color, DoubleSide, EqualStencilFunc, ReplaceStencilOp, ShaderMaterial, Vector2, Vector3 } from "three"
import { paperFragment, paperVertex, reflectFragment, reflectVertex } from "./shaders"
import { noiseTexture } from "./textures"

// Uniforms every material shares by reference: change the weather once, the whole
// book changes with it.
export const createAir = () => ({
    uTime: { value: 0 },
    uFog: { value: new Color() },
    uTop: { value: new Color() },
    uSun: { value: new Color() },
    uSunDir: { value: new Vector3(0, 0.1, -1) },
    uSunSize: { value: 1 },
    uFogStart: { value: 10 },
    uDensity: { value: 0.04 },
    uMist: { value: 0.5 },
    uNoise: { value: noiseTexture() },
    uKey: { value: new Color() },
    uShade: { value: new Color() },
    uWater: { value: new Color() },
    uLit: { value: 0.7 },
    uBlaze: { value: 0 },
    uStars: { value: 0 },
    uOpen: { value: 1 },
    uScale: { value: 1 },
    // 1 while the book lies shut in the shop
    uShop: { value: 1 },
    // what throws a shadow on the counter: left edge and height of the book
    uBook: { value: new Vector2(0, 0) },
})

export const paperMaterial = (air, { sway = 0, wave = 0, map = null, water = false } = {}) =>
    new ShaderMaterial({
        vertexShader: paperVertex,
        fragmentShader: paperFragment,
        side: DoubleSide,
        // water marks where reflections are allowed to appear
        stencilWrite: Boolean(water),
        stencilRef: 1,
        stencilFunc: AlwaysStencilFunc,
        stencilZPass: ReplaceStencilOp,
        uniforms: {
            ...air,
            uSway: { value: sway },
            uWave: { value: wave },
            uHover: { value: 0 },
            uMap: { value: map },
        },
    })

export const reflectMaterial = (air) =>
    new ShaderMaterial({
        vertexShader: reflectVertex,
        fragmentShader: reflectFragment,
        side: DoubleSide,
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: EqualStencilFunc,
        uniforms: { ...air },
    })
