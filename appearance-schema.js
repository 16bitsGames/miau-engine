import { z } from 'zod';
import { customAccessories } from './accessory-schema.js';
import { accessorySlots } from './public/accessory-slots.js';
import { proportions } from './public/avatar-proportions.js';

const color = z.string().regex(/^#[\da-f]{6}$/i);
export const appearanceSchema = z.object({
  skin:color,hairColor:color,shirt:color,pants:color,shoes:color,
  hair:z.enum(['none','short','curly','long']),accessory:z.enum(['none','cap','glasses','backpack']),
    customAccessories,
    ...Object.fromEntries(Object.entries(accessorySlots).map(([field,{options}])=>[field,z.enum(Object.keys(options)).optional()])),
    ...Object.fromEntries(Object.entries(proportions).map(([field,{min,max}])=>[field,z.number().min(min).max(max).optional()]))
});
