import 'fake-indexeddb/auto';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { ProjectManager } from '../../src/games/art-studio/project-manager';

describe('Art Studio IndexedDB project storage', () => {
  const manager = new ProjectManager();
  const testNamePrefix = 'اختبار تخزين شاورما ';

  afterEach(async () => {
    const saved = await manager.listProjects();
    for (const project of saved) {
      if (project.name.startsWith(testNamePrefix)) {
        await manager.deleteProject(project.id);
      }
    }
  });

  afterAll(() => manager.close());

  it('saves, lists, loads and deletes a project with layer blobs', async () => {
    const now = Date.now();
    const layerBlob = new Blob(['layer-bitmap-data'], { type: 'image/png' });
    const thumbnail = new Blob(['thumbnail-data'], { type: 'image/png' });
    const saved = await manager.save({
      name: testNamePrefix + 'واحدة',
      width: 960,
      height: 1280,
      activeLayerId: 'layer-1',
      layers: [{
        id: 'layer-1',
        name: 'الطبقة 1',
        visible: true,
        opacity: 1,
        bitmap: layerBlob
      }],
      thumbnail,
      createdAt: now
    });

    expect(saved.id).toBeTruthy();
    expect(saved.schemaVersion).toBe(1);
    expect(saved.createdAt).toBe(now);

    const listed = await manager.listProjects();
    expect(listed.some(item => item.id === saved.id && item.name === saved.name)).toBe(true);

    const loaded = await manager.loadProject(saved.id);
    expect(loaded?.layers).toHaveLength(1);
    expect(loaded?.layers[0]?.bitmap.size).toBe(layerBlob.size);
    expect(loaded?.thumbnail.size).toBe(thumbnail.size);

    expect(await manager.deleteProject(saved.id)).toBe(true);
    expect(await manager.loadProject(saved.id)).toBeNull();
    expect(await manager.deleteProject(saved.id)).toBe(false);
  });

  it('updates an existing project without changing its original creation time', async () => {
    const thumbnail = new Blob(['preview']);
    const original = await manager.save({
      name: testNamePrefix + 'قبل',
      width: 1024,
      height: 1024,
      activeLayerId: 'layer-a',
      layers: [{
        id: 'layer-a',
        name: 'خلفية',
        visible: true,
        opacity: 1,
        bitmap: new Blob(['initial'])
      }],
      thumbnail,
      createdAt: 1234
    });

    const updated = await manager.save({
      id: original.id,
      name: testNamePrefix + 'بعد',
      width: 1024,
      height: 1024,
      activeLayerId: 'layer-a',
      layers: [{
        id: 'layer-a',
        name: 'خلفية',
        visible: false,
        opacity: 0.5,
        bitmap: new Blob(['updated'])
      }],
      thumbnail,
      createdAt: original.createdAt
    });

    expect(updated.id).toBe(original.id);
    expect(updated.createdAt).toBe(1234);
    expect((await manager.loadProject(original.id))?.name).toBe(testNamePrefix + 'بعد');
  });

  it('rejects an active layer that is missing or duplicate layer ids', async () => {
    const validLayer = {
      id: 'layer-a',
      name: 'الطبقة',
      visible: true,
      opacity: 1,
      bitmap: new Blob(['bitmap'])
    };
    const base = {
      name: testNamePrefix + 'طبقات',
      width: 960,
      height: 960,
      activeLayerId: 'missing',
      layers: [validLayer],
      thumbnail: new Blob(['preview'])
    };
    await expect(manager.save(base)).rejects.toThrow('الطبقة النشطة مش موجودة');
    await expect(manager.save({
      ...base,
      activeLayerId: 'layer-a',
      layers: [validLayer, { ...validLayer, name: 'مكررة' }]
    })).rejects.toThrow('بيانات إحدى طبقات الرسمة');
  });

  it('rejects invalid canvas dimensions and empty layer lists', async () => {
    const base = {
      name: testNamePrefix + 'غير صالح',
      width: 96,
      height: 1280,
      activeLayerId: 'layer-1',
      layers: [{
        id: 'layer-1',
        name: 'الطبقة 1',
        visible: true,
        opacity: 1,
        bitmap: new Blob(['data'])
      }],
      thumbnail: new Blob(['preview'])
    };

    await expect(manager.save(base)).rejects.toThrow('مقاس لوحة الرسم');
    await expect(manager.save({
      ...base,
      width: 960,
      layers: []
    })).rejects.toThrow('عدد طبقات المشروع');
  });
});
