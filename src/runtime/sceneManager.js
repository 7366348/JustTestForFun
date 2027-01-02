export class SceneManager {
  constructor(services = {}) {
    this.scenes = new Map();
    this.activeName = null;
    this.activeScene = null;
    this.services = services;
  }

  setServices(services = {}) {
    this.services = { ...this.services, ...services };
  }

  register(name, scene) {
    this.scenes.set(name, scene);
  }

  switchTo(name, params = {}) {
    const next = this.scenes.get(name);
    if (!next) {
      throw new Error(`Scene not registered: ${name}`);
    }
    if (this.activeScene && typeof this.activeScene.onExit === 'function') {
      this.activeScene.onExit();
    }
    this.activeName = name;
    this.activeScene = next;
    if (typeof this.services.onSceneChange === 'function') {
      this.services.onSceneChange(name, next);
    }
    if (typeof this.activeScene.onEnter === 'function') {
      this.activeScene.onEnter(params);
    }
  }

  update(dt) {
    if (this.activeScene && typeof this.activeScene.update === 'function') {
      this.activeScene.update(dt);
    }
  }

  render(ctx, viewport) {
    if (this.activeScene && typeof this.activeScene.render === 'function') {
      this.activeScene.render(ctx, viewport);
    }
  }

  dispatchPointer(type, point, rawEvent) {
    if (!this.activeScene) return;
    const handlerName =
      type === 'down'
        ? 'onPointerDown'
        : type === 'move'
        ? 'onPointerMove'
        : type === 'up'
        ? 'onPointerUp'
        : 'onPointerCancel';
    if (typeof this.activeScene[handlerName] === 'function') {
      this.activeScene[handlerName](point, rawEvent);
    }
  }

  dispatchKeyDown(event) {
    if (this.activeScene && typeof this.activeScene.onKeyDown === 'function') {
      this.activeScene.onKeyDown(event);
    }
  }

  dispatchVisibilityChange(hidden) {
    if (this.activeScene && typeof this.activeScene.onVisibilityChange === 'function') {
      this.activeScene.onVisibilityChange(hidden);
    }
  }
}
