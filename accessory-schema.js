import {localLightSchema} from './light-schema.js';
import { z } from 'zod';
import { accessoryMounts,accessoryShapes,accessorySides,accessoryPartLimit,accessoryEffectOptions } from './public/accessory-blueprint.js';

function vector(min,max) {
  const value = z.number().min(min).max(max);
  return z.tuple([value,value,value]);
}
const color=z.string().regex(/^#[a-f\d]{6}$/i);
function effectSchema(type){
  return z.object(Object.fromEntries(Object.entries(accessoryEffectOptions[type]).map(([key,{min,max,step}])=>[
    key,key==='color' ? color : (step===1 ? z.number().int() : z.number()).min(min).max(max)
  ]))).optional();
}
const accessory = z.object({
  effects:z.object({position:vector(-2,2),light:localLightSchema.optional(),lightPart:z.number().int().min(0).max(accessoryPartLimit-1).optional(),particles:effectSchema('particles')}).optional(),
  slot:z.enum(Object.keys(accessoryMounts)),name:z.string().trim().min(1).max(60),side:z.enum(accessorySides),
  parts:z.array(z.object({shape:z.enum(Object.keys(accessoryShapes)),color,
    position:vector(-2,2),rotation:vector(-360,360),scale:vector(.025,2)})).min(1).max(accessoryPartLimit)
});
export const customAccessories = z.partialRecord(z.enum(Object.keys(accessoryMounts)),accessory)
  .refine(slots=>Object.entries(slots).every(([slot,value])=>slot===value.slot)).optional();
