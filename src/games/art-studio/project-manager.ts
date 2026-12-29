import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { MAX_ART_STUDIO_MEMORY_BYTES, MAX_CANVAS_DIMENSION, MAX_HISTORY_BYTES, MAX_LAYER_IMAGE_BYTES, MAX_LAYER_PIXEL_BYTES, MAX_LAYERS, MAX_PROJECT_IMAGE_BYTES, MAX_PROJECT_THUMBNAIL_BYTES, MIN_CANVAS_DIMENSION } from './types';
import type { SavedArtProject } from './types';

const DATABASE_NAME = 'shawarma-art-studio';
const DATABASE_VERSION = 1;
const STORE_NAME = 'projects';

export interface ProjectSummary {
  id: string;
  name: string;
  width: number;
  height: number;
  thumbnail: Blob;
  createdAt: number;
  updatedAt: number;
}

export interface NewProjectInput {
  name: string;
  width: number;
  height: number;
  activeLayerId: string;
  layers: SavedArtProject['layers'];
  thumbnail: Blob;
  id?: string;
  createdAt?: number;
}

function createId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `art-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('فشل الوصول لمشروع الرسم'));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('عملية الحفظ اتلغت'));
    transaction.onerror = () => reject(transaction.error ?? new Error('حصل خطأ أثناء حفظ المشروع'));
  });
}

export class ProjectManager {
  private database: Promise<IDBDatabase> | null = null;

  async save(input: NewProjectInput): Promise<SavedArtProject> {
    const database = await this.openDatabase();
    const now = Date.now();
    const project: SavedArtProject = {
      schemaVersion: 1,
      id: input.id ?? createId(),
      name: input.name.trim().slice(0, 48) || 'رسمة جديدة',
      width: this.validateDimension(input.width),
      height: this.validateDimension(input.height),
      activeLayerId: input.activeLayerId,
      layers: input.layers,
      thumbnail: input.thumbnail,
      createdAt: input.createdAt ?? now,
      updatedAt: now
    };
    if (project.layers.length === 0 || project.layers.length > MAX_LAYERS) {
      throw new Error('عدد طبقات المشروع غير صالح');
    }
    const layerIds = new Set<string>();
    for (const layer of project.layers) {
      if (
        !layer.id ||
        typeof layer.name !== 'string' ||
        !layer.name.trim() ||
        typeof layer.visible !== 'boolean' ||
        !Number.isFinite(layer.opacity) ||
        layer.opacity < 0 ||
        layer.opacity > 1 ||
        !(layer.bitmap instanceof Blob) ||
        layerIds.has(layer.id)
      ) {
        throw new Error('بيانات إحدى طبقات الرسمة غير صالحة');
      }
      layerIds.add(layer.id);
    }
    if (!layerIds.has(project.activeLayerId)) {
      throw new Error('الطبقة النشطة مش موجودة في المشروع');
    }
    if (!this.isValidProjectRecord(project)) {
      throw new Error('حجم أو بيانات مشروع الرسم خارج الحدود الآمنة.');
    }
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).put(project);
    await transactionDone(transaction);
    return project;
  }

  async listProjects(): Promise<ProjectSummary[]> {
    const database = await this.openDatabase();
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const completed = transactionDone(transaction);
    const records = await requestResult<SavedArtProject[]>(transaction.objectStore(STORE_NAME).getAll());
    await completed;
    return records
      .filter(record => this.isValidProjectRecord(record))
      .map(({ id, name, width, height, thumbnail, createdAt, updatedAt }) => ({
        id, name, width, height, thumbnail, createdAt, updatedAt
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async loadProject(id: string): Promise<SavedArtProject | null> {
    const database = await this.openDatabase();
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const completed = transactionDone(transaction);
    const record = await requestResult<SavedArtProject | undefined>(
      transaction.objectStore(STORE_NAME).get(id)
    );
    await completed;
    if (!record) return null;
    if (!this.isValidProjectRecord(record)) {
      throw new Error('ملف الرسمة تالف أو غير متوافق مع حدود التخزين الآمن.');
    }
    return record;
  }

  async deleteProject(id: string): Promise<boolean> {
    const database = await this.openDatabase();
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const completed = transactionDone(transaction);
    const store = transaction.objectStore(STORE_NAME);
    const existing = await requestResult<SavedArtProject | undefined>(store.get(id));
    if (!existing) {
      await completed;
      return false;
    }
    store.delete(id);
    await completed;
    return true;
  }

  async exportPng(blob: Blob, suggestedName: string): Promise<void> {
    const safeName = suggestedName
      .trim()
      .replace(/[^\p{L}\p{N}_-]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'shawarma-art';
    const fileName = `${safeName}.png`;

    if (Capacitor.isNativePlatform()) {
      const data = await this.blobToBase64(blob);
      const path = `Shawarma/Exports/${fileName}`;
      const saved = await Filesystem.writeFile({
        path,
        data,
        directory: Directory.Documents,
        recursive: true
      });
      await Share.share({
        title: 'رسمة من شاورما',
        text: 'رسمة اتعملت في استوديو شاورما',
        files: [saved.uri],
        dialogTitle: 'مشاركة الرسمة'
      });
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  close(): void {
    if (!this.database) return;
    void this.database.then(database => database.close()).catch(() => undefined);
    this.database = null;
  }

  private openDatabase(): Promise<IDBDatabase> {
    if (typeof indexedDB === 'undefined') {
      return Promise.reject(new Error('التخزين المحلي المتقدم مش متاح في المتصفح ده'));
    }
    if (this.database) return this.database;

    this.database = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
      };
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => {
          database.close();
          this.database = null;
        };
        resolve(database);
      };
      request.onerror = () => {
        this.database = null;
        reject(request.error ?? new Error('تعذر فتح معرض الرسومات'));
      };
      request.onblocked = () => {
        this.database = null;
        reject(new Error('اقفل أي نسخة قديمة من التطبيق وافتحه تاني'));
      };
    });
    return this.database;
  }

  private isValidProjectRecord(value: unknown): value is SavedArtProject {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const record = value as Partial<SavedArtProject>;
    if (
      record.schemaVersion !== 1 ||
      typeof record.id !== 'string' || !record.id.trim() ||
      typeof record.name !== 'string' || !record.name.trim() || record.name.length > 48 ||
      !Number.isInteger(record.width) || record.width! < MIN_CANVAS_DIMENSION || record.width! > MAX_CANVAS_DIMENSION ||
      !Number.isInteger(record.height) || record.height! < MIN_CANVAS_DIMENSION || record.height! > MAX_CANVAS_DIMENSION ||
      typeof record.activeLayerId !== 'string' ||
      !Array.isArray(record.layers) || record.layers.length < 1 || record.layers.length > MAX_LAYERS ||
      record.width! * record.height! * 4 * record.layers.length > MAX_LAYER_PIXEL_BYTES ||
      record.width! * record.height! * 4 * (record.layers.length + 2) + MAX_HISTORY_BYTES > MAX_ART_STUDIO_MEMORY_BYTES ||
      !(record.thumbnail instanceof Blob) || record.thumbnail.size <= 0 || record.thumbnail.size > MAX_PROJECT_THUMBNAIL_BYTES ||
      !Number.isFinite(record.createdAt) || !Number.isFinite(record.updatedAt)
    ) return false;

    const ids = new Set<string>();
    let totalBytes = 0;
    for (const layer of record.layers) {
      if (
        !layer || typeof layer.id !== 'string' || !layer.id.trim() || ids.has(layer.id) ||
        typeof layer.name !== 'string' || !layer.name.trim() || layer.name.length > 32 ||
        typeof layer.visible !== 'boolean' || !Number.isFinite(layer.opacity) || layer.opacity < 0 || layer.opacity > 1 ||
        (layer.blendMode !== undefined && !['source-over', 'multiply', 'screen', 'overlay'].includes(layer.blendMode)) ||
        !(layer.bitmap instanceof Blob) || layer.bitmap.size <= 0 || layer.bitmap.size > MAX_LAYER_IMAGE_BYTES
      ) return false;
      ids.add(layer.id);
      totalBytes += layer.bitmap.size;
      if (totalBytes > MAX_PROJECT_IMAGE_BYTES) return false;
    }
    return ids.has(record.activeLayerId);
  }

  private validateDimension(value: number): number {
    if (!Number.isInteger(value) || value < MIN_CANVAS_DIMENSION || value > MAX_CANVAS_DIMENSION) {
      throw new Error('مقاس لوحة الرسم لازم يكون من 256 لحد 2048 بكسل');
    }
    return value;
  }

  private async blobToBase64(blob: Blob): Promise<string> {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = '';
    const chunkSize = 0x8000;
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
    }
    return btoa(binary);
  }
}

export const projects = new ProjectManager();
