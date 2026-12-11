import {z} from 'zod';
import {lightTypes,lightFields} from './public/light-settings.js';

const {intensity,range,angle,height}=lightFields;
export const localLightSchema=z.object({
  color:z.string().regex(/^#[a-f\d]{6}$/i),
  intensity:z.number().min(intensity.min).max(intensity.max),
  range:z.number().min(range.min).max(range.max),
  type:z.enum(Object.keys(lightTypes)).optional(),
  angle:z.number().min(angle.min).max(angle.max).optional(),
  height:z.number().min(height.min).max(height.max).optional(),
  startsOff:z.boolean().optional()
});
