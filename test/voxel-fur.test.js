import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Avatar, Style } from '@dicebear/core';
import voxelArt from '@dicebear/styles/voxel-art.json' with { type: 'json' };
import voxelFur from '../dist/voxel-fur.json' with { type: 'json' };
import { createDefinition } from '../src/definition.js';

const human = new Style(voxelArt); // Style validates against the schema.
const fur = new Style(voxelFur);
const animals = Object.keys(voxelFur.components.animal.variants);
const svg = (style, options) => new Avatar(style, options).toString();
const SKIN = '#123456';

/** Every path of an SVG as `d|fill|opacity`; `fill` defaults to `inherited`. */
const paths = (text, inherited) =>
  [...text.matchAll(/<path ([^>]*)\/>/g)].map(([, a]) => {
    const get = (name) => a.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1];
    return `${get('d')}|${get('fill') ?? inherited}|${get('fill-opacity') ?? 1}`;
  });

test('dist is up to date with the sources', () => {
  assert.deepEqual(voxelFur, JSON.parse(JSON.stringify(createDefinition(voxelArt))));
});

test('canvas, shadow, shoes and legs match Voxel Art', () => {
  const lower = ({ canvas }) => canvas.elements.filter((e) => e.name === 'path');
  assert.ok(lower(voxelArt).length > 10);
  assert.deepEqual(lower(voxelFur), lower(voxelArt));
  assert.equal(voxelFur.canvas.width, voxelArt.canvas.width);
  assert.equal(voxelFur.canvas.height, voxelArt.canvas.height);
});

for (const part of ['outfit', 'eyes', 'eyebrows', 'cheeks', 'glasses', 'mouth', 'top']) {
  test(`${part} is drawn exactly as in Voxel Art, with fur for skin`, () => {
    for (const [name, variant] of Object.entries(voxelFur.components[part].variants)) {
      const original = structuredClone(voxelArt.components[part].variants[name]);
      for (const { attributes } of original.elements) {
        if (attributes.fill?.name === 'skin') delete attributes.fill;
      }
      assert.deepEqual(variant, original, name);
    }
  });
}

test('the same seed keeps outfit, face and colors in both styles', () => {
  for (let i = 0; i < 50; i++) {
    const seed = `seed-${i}`;
    const used = (style) =>
      [...svg(style, { seed, topProbability: 0 }).matchAll(/<g id="((?:outfit|eyes|eyebrows|cheeks|glasses|mouth)-\w+)/g)]
        .map((m) => m[1]).sort();
    assert.deepEqual(used(fur), used(human), seed);
  }
});

for (const animal of animals) {
  test(`${animal}: outfit and hands line up with Voxel Art`, () => {
    for (const outfitVariant of Object.keys(voxelArt.components.outfit.variants)) {
      const options = { seed: 'x', outfitVariant, topProbability: 0, beardProbability: 0 };
      const mine = new Set(paths(svg(fur, { ...options, animalVariant: animal, [`${animal}Color`]: SKIN }), SKIN));
      const theirs = svg(human, { ...options, skinColor: SKIN });
      const outfit = theirs.match(/<g id="outfit-[^>]*>(.*?)<\/g>/)[1];
      for (const path of paths(outfit, SKIN)) {
        assert.ok(mine.has(path), `${outfitVariant}: ${path}`);
      }
    }
  });

  test(`${animal}: stays on the canvas`, () => {
    const numbers = [];
    const walk = (element) => {
      const d = element.attributes?.d;
      // Generated artwork uses absolute M/L polygons and M..h..v..h rectangles.
      if (d) {
        for (const [, x, y] of d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) numbers.push([+x, +y]);
      }
      element.children?.forEach(walk);
    };
    voxelFur.components.animal.variants[animal].elements.forEach(walk);
    for (const [x, y] of numbers) {
      assert.ok(x >= 0 && x <= 128 && y >= 0 && y <= 128, `${x} ${y}`);
    }
  });

  test(`${animal}: gradients and custom colors render`, () => {
    const text = svg(fur, {
      seed: 'x', animalVariant: animal,
      [`${animal}Color`]: ['#ff0000', '#0000ff'], [`${animal}ColorFill`]: 'linear',
    });
    assert.match(text, /<g fill="url\(#[^)]+\)"/);
  });
}
