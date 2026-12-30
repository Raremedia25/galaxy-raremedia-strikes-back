// The pilot photo shown on the player's own ship and weapons.
// Default = the game owner's photo (src/assets/commander.jpg); every player can choose their own in the main menu.
// The chosen photo is kept only on the player's device (LocalStorage), never sent anywhere.
const KEY = 'galaxyAirAttackFighter.pilot', TEX = 'pilot_face';

const loadImage = (src) => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('This picture cannot be opened')); i.src = src; });

export const Pilot = {
  ver: 0,                                   // grows whenever the photo changes, so pictures made from it are rebuilt
  custom() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } },
  /** Texture key of the pilot photo: the player's own, or the default. */
  key(scene) { return scene.textures.exists(TEX) ? TEX : 'commander_face'; },
  isCustom(scene) { return scene.textures.exists(TEX); },

  /** Put the saved photo (if any) into the game. Called once while the game starts. */
  async load(scene) {
    const data = this.custom();
    if (!data) return;
    try { const img = await loadImage(data); if (!scene.textures.exists(TEX)) scene.textures.addImage(TEX, img); } catch (e) { /* broken photo: use the default */ }
  },

  /** Use a picture file chosen by the player: cut to a square around the middle, shrunk, saved on this device. */
  async choose(scene, file) {
    if (!file || !/^image\//.test(file.type)) throw new Error('Choose a picture file');
    const url = URL.createObjectURL(file);
    try {
      const src = await loadImage(url), side = Math.min(src.width, src.height), cv = document.createElement('canvas');
      cv.width = cv.height = 192;
      cv.getContext('2d').drawImage(src, (src.width - side) / 2, Math.max(0, (src.height - side) * 0.3), side, side, 0, 0, 192, 192);
      const data = cv.toDataURL('image/jpeg', 0.86);
      try { localStorage.setItem(KEY, data); } catch (e) { /* storage full: the photo still works until the game is closed */ }
      const img = await loadImage(data);
      if (scene.textures.exists(TEX)) scene.textures.remove(TEX);
      scene.textures.addImage(TEX, img);
      this.ver++;
    } finally { URL.revokeObjectURL(url); }
  },

  /** Back to the default pilot photo. */
  reset(scene) {
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    if (scene.textures.exists(TEX)) scene.textures.remove(TEX);
    this.ver++;
  },
};
