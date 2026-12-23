import { sampleData } from './domain.js';

const KEY = 'civbyte-quoteflow-demo-v1';

export class DemoStore {
  constructor(storage = localStorage) { this.storage = storage; }
  async read() {
    const value = this.storage.getItem(KEY);
    if (!value) { const seed = sampleData(); this.storage.setItem(KEY, JSON.stringify(seed)); return seed; }
    return JSON.parse(value);
  }
  async save(kind, value) {
    const data = await this.read();
    if (kind === 'settings') data.settings = value;
    else { const index = data[kind].findIndex(x => x.id === value.id); if (index >= 0) data[kind][index] = value; else data[kind].push(value); }
    this.storage.setItem(KEY, JSON.stringify(data));
  }
  async remove(kind, id) { const data = await this.read(); data[kind] = data[kind].filter(x => x.id !== id); this.storage.setItem(KEY, JSON.stringify(data)); }
  async reset() { this.storage.removeItem(KEY); return this.read(); }
}
