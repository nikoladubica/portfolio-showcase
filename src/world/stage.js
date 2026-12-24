import { Group, Mesh, Vector3 } from "three"
import { paperMaterial, reflectMaterial } from "./materials"
import { shadows } from "./effects"
import { clamp, springOut } from "./random"

const HALF_PI = Math.PI / 2

// One spread's scenery. Everything placed with `stand` folds flat into the page and
// springs back up, the way a pop-up book does.
export class Stage {
    constructor(air) {
        // each stage opens on its own, so its lamps can fade while another's burn
        this.air = { ...air, uOpen: { value: 0 } }
        this.root = new Group()
        this.pieces = []
        this.anchors = {}
        this.hot = []
        this.tickers = []
        this.mirrors = []
        this.materials = new Map()
        this.owned = []
        this.amount = -1
    }

    material(options = {}) {
        const key = JSON.stringify(options)
        if (options.unique || !this.materials.has(key)) {
            const m = paperMaterial(this.air, options)
            this.owned.push(m)
            if (options.unique) return m
            this.materials.set(key, m)
        }
        return this.materials.get(key)
    }

    mesh(paper, options) {
        return new Mesh(paper.build ? paper.build() : paper, this.material(options))
    }

    // Put a paper piece on the page.
    //   mode "hinge" folds back about its rear edge, "rise" slides up out of the page,
    //   "grow" scales up. delay orders the unfolding, 0 (first) to 1 (last).
    stand(paper, { x = 0, y = 0, z = 0, ry = 0, delay = 0, mode = "hinge", sway = 0, id = null, parent = null } = {}) {
        const mesh = this.mesh(paper, id ? { unique: true, sway } : { sway })
        const back = mesh.geometry.boundingBox.min.z
        const outer = new Group()
        outer.position.set(x, y, z)
        outer.rotation.y = ry
        const hinge = new Group()
        hinge.position.z = mode === "hinge" ? back : 0
        mesh.position.z = mode === "hinge" ? -back : 0
        hinge.add(mesh)
        outer.add(hinge)
        ;(parent || this.root).add(outer)
        const piece = { outer, hinge, mesh, mode, delay, id }
        this.pieces.push(piece)
        if (id) {
            mesh.userData.id = id
            this.hot.push(mesh)
        }
        return piece
    }

    // A moving part glued to a standing piece, in that piece's own coordinates
    attach(piece, paper, x = 0, y = 0, z = 0, options = {}) {
        const g = new Group()
        g.position.set(x, y, z)
        const mesh = this.mesh(paper, options)
        g.add(mesh)
        piece.mesh.add(g)
        return g
    }

    add(object) {
        this.root.add(object)
        return object
    }

    anchor(id, x, y, z, parent = null) {
        const o = new Group()
        o.position.set(x, y, z)
        ;(parent || this.root).add(o)
        this.anchors[id] = o
        return o
    }

    tick(fn) {
        this.tickers.push(fn)
    }

    // Mirror standing pieces in whatever water lies in front of them
    reflect(pieces) {
        const m = reflectMaterial(this.air)
        this.owned.push(m)
        for (const piece of pieces) {
            const twin = new Mesh(piece.mesh.geometry, m)
            twin.frustumCulled = false
            twin.renderOrder = 1
            twin.matrixAutoUpdate = false
            this.root.add(twin)
            this.mirrors.push([piece.mesh, twin])
        }
    }

    // Soft pools of shade where things touch the page, falling away from the light
    castShadows() {
        const pools = this.pieces
            .filter(({ outer, mesh }) => outer.parent === this.root && outer.position.y < 0.01 && mesh.geometry.boundingBox.max.x - mesh.geometry.boundingBox.min.x < 8)
            .map(({ outer, mesh }) => {
                const { min, max } = mesh.geometry.boundingBox
                const tall = Math.min(1.2, max.y * 0.22)
                return [outer.position.x, outer.position.z, outer.rotation.y, (min.x + max.x) / 2 + tall * 0.5, (min.z + max.z) / 2 + 0.08, max.x - min.x + tall + 0.5, max.z - min.z + 0.7]
            })
        this.root.add(shadows(this.air, pools))
    }

    // 0 folded flat, 1 standing
    unfold(amount) {
        if (amount === this.amount) return
        this.amount = amount
        this.air.uOpen.value = clamp(amount * 2.4 - 1.4)
        this.root.visible = amount > 0.001
        for (const { hinge, mode, delay } of this.pieces) {
            const t = clamp((amount - delay * 0.5) / 0.5)
            const e = springOut(t)
            hinge.visible = t > 0.002
            if (mode === "hinge") {
                hinge.rotation.x = -HALF_PI * (1 - e)
                hinge.scale.z = Math.max(0.02, clamp(t * 1.6))
            } else if (mode === "rise") {
                hinge.scale.y = Math.max(0.001, e)
            } else {
                hinge.scale.setScalar(Math.max(0.001, e))
            }
        }
    }

    update(t, dt) {
        for (const fn of this.tickers) fn(t, dt)
        if (this.mirrors.length) {
            this.root.updateMatrixWorld(true)
            for (const [mesh, twin] of this.mirrors) {
                twin.visible = this.amount > 0.05
                twin.matrixWorld.copy(mesh.matrixWorld)
                twin.matrixWorldAutoUpdate = false
            }
        }
    }

    where(id, out = new Vector3()) {
        const o = this.anchors[id]
        return o ? o.getWorldPosition(out) : null
    }

    dispose() {
        this.root.traverse((o) => {
            o.geometry?.dispose()
            if (o.material && !this.owned.includes(o.material)) o.material.dispose()
        })
        this.owned.forEach((m) => m.dispose())
    }
}
