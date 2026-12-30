// Две карты игры. У каждой своя сцена, машина, камера и дым; правила гонки различаются только тут и в main.js.
import * as THREE from 'three';
import { loadCity, City } from './city.js';
import { Route } from './route.js';
import { Night } from './night.js';
import { Nav } from './nav.js';
import { MapView } from './mapView.js';
import { Sky } from './sky.js';
import { Track } from './track.js';
import { Car } from './car.js';
import { CameraRig } from './camera.js';
import { Particles } from './particles.js';

const WHITE = new THREE.Color(1, 1, 1);
const GRID = -4;                       // стартовое место, отсчётов от линии

class World {
  // Общая часть: машина, дым и камера поверх уже построенной дороги
  finish(renderer, store, envMap) {
    this.renderer = renderer;
    this.car = new Car(this.scene, this.track, envMap, store.car, store.garage);
    this.toStart();
    this.particles = new Particles(this.scene);
    this.rig = new CameraRig(this.track);
  }
  toStart() { this.car.place(GRID, this.gridSide); this.car.safe = []; }
  // Машину и настройки могли поменять, пока карта была выключена
  sync(store) {
    if (this.car.id !== store.car) this.car.use(store.car);
    this.car.applyGarage(store.garage);
  }
}

export class CityWorld extends World {
  static async load(renderer, store, onProgress) { return new CityWorld(renderer, store, await loadCity(onProgress)); }

  constructor(renderer, store, data) {
    super();
    this.id = 'city'; this.exposure = 1.15; this.gridSide = 0;
    this.scene = new THREE.Scene();
    this.city = new City(this.scene, data);
    this.track = new Route(this.scene, this.city);
    this.night = new Night(this.scene, renderer, this.city);
    this.finish(renderer, store, this.night.envMap);
    this.nav = new Nav(this.scene, this.city);
    this.mapView = new MapView(document.getElementById('bigmap'), this.city, this.track, this.nav);
  }
  setQuality(q) { this.night.setQuality(q); this.city.setQuality(q); this.particles.setQuality(q); }
  setView(d) { this.city.setView(d); this.rig.setView(d); }
  resize(w, h) { this.rig.resize(w, h); this.night.resize(w, h, this.rig.cam); }
  setGate(c, state) { this.track.setGate(c, state); }
  update(dt, tick, { paused, state }) {
    this.night.update(this.rig.cam, this.car, dt);
    const lit = Math.min(0.42, 0.12 + this.night.level * 0.12);
    this.particles.mat.uniforms.lit.value.copy(this.night.key.color).lerp(WHITE, 0.55).multiplyScalar(lit);
    this.city.update(this.rig.cam.position, paused ? 0 : dt, tick); this.track.update(this.city.u.time.value);
    this.track.group.visible = !this.nav.path && ['race', 'pause', 'settings'].includes(state);
  }
  render() { this.night.render(this.rig.cam, this.rig.cam.position.y > 9.5 && this.car.view.pos.y > 5 ? this.car.view.pos.y : 0); }
}

export class ForestWorld extends World {
  static async load(renderer, store) { return new ForestWorld(renderer, store); }

  constructor(renderer, store) {
    super();
    this.id = 'forest'; this.exposure = 1.14; this.gridSide = 2.8;
    this.scene = new THREE.Scene();
    this.sky = new Sky(this.scene, renderer);
    this.track = new Track(this.scene);
    this.finish(renderer, store, this.sky.envMap);
  }
  setQuality(q) { this.sky.setQuality(q); this.track.setQuality(q); this.particles.setQuality(q); }
  setView(d) {
    this.track.setView(d); this.rig.setView(d);
    this.scene.fog.density = Math.max(0.00105, 1.3 / (d * 0.6));
  }
  resize(w, h) { this.rig.resize(w, h); }
  setGate(c, state) { this.track.setGantry(c, state); }
  update(dt, tick) {
    this.sky.update(this.rig.cam, this.car.view.pos);
    if (tick % 8 === 0) this.track.update(this.rig.cam.position);
  }
  render() { this.renderer.render(this.scene, this.rig.cam); }
}

export const WORLDS = { city: CityWorld, forest: ForestWorld };
