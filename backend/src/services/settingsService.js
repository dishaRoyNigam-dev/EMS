import Settings from '../models/Settings.js';

/** Settings are a singleton document; create it lazily with schema defaults. */
export const getSettings = async () => {
  let s = await Settings.findOne();
  if (!s) {
    try {
      s = await Settings.create({});
    } catch (err) {
      if (err.code !== 11000) throw err;
      s = await Settings.findOne();
    }
  }
  return s;
};
