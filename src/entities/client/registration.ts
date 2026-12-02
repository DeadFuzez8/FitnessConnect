import { z } from 'zod';
import { measurement, RANGES } from '@/shared/lib/validation';
import {
  accountPhoneSchema,
  emailSchema,
  emptyAsUndefined,
  optionalText,
  passwordSchema,
} from '@/shared/lib/schema';
import { ageSchema, clientSchema, experienceSchema, goalSchema, limitationsSchema } from './model';

export const registrationInputSchema = z
  .object({
    firstName: clientSchema.shape.firstName,
    lastName: z.string().trim().max(60).default(''),
    email: emptyAsUndefined(emailSchema),
    phone: emptyAsUndefined(accountPhoneSchema),
    password: passwordSchema,
    age: ageSchema,
    goal: goalSchema,
    limitations: limitationsSchema,
    experience: experienceSchema,
    experienceNote: optionalText(500),
    currentDiet: optionalText(1000),
    weight: measurement(RANGES.weight),
    height: measurement(RANGES.height),
    waist: measurement(RANGES.waist),
    hips: measurement(RANGES.hips),
    chest: measurement(RANGES.chest).optional(),
    arm: measurement(RANGES.arm).optional(),
    leg: measurement(RANGES.leg).optional(),
  })
  .refine(({ email, phone }) => !!(email || phone), {
    path: ['email'],
    message: 'Укажите почту или телефон',
  });
export type RegistrationInput = z.input<typeof registrationInputSchema>;
