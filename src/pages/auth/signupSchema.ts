import { z } from 'zod';
import { EXPERIENCE_LABELS } from '@/entities/client/model';
import { accountPhoneSchema, emailSchema } from '@/shared/lib/schema';
import { RANGES, requiredNumber } from '@/shared/lib/validation';

export const accountSchema = z
  .object({
    firstName: z.string().trim().min(1, 'Укажите имя'),
    lastName: z.string().trim().min(1, 'Укажите фамилию'),
    email: z
      .string()
      .trim()
      .pipe(z.union([z.literal(''), emailSchema])),
    phone: z
      .string()
      .trim()
      .pipe(z.union([z.literal(''), accountPhoneSchema])),
    password: z
      .string()
      .min(8, 'Минимум 8 символов')
      .regex(/[A-Za-zА-Яа-яЁё]/, 'Добавьте хотя бы одну букву')
      .regex(/\d/, 'Добавьте хотя бы одну цифру'),
    passwordRepeat: z.string().min(1, 'Повторите пароль'),
  })
  .refine(({ email, phone }) => !!(email || phone), {
    path: ['email'],
    message: 'Укажите почту или телефон',
  })
  .refine((d) => d.passwordRepeat === '' || d.password === d.passwordRepeat, {
    path: ['passwordRepeat'],
    message: 'Пароли не совпадают',
  });

export const profileSchema = z
  .object({
    age: z
      .string()
      .trim()
      .min(1, 'Укажите возраст')
      .refine((v) => /^\d{1,3}$/.test(v) && +v >= 14 && +v <= 90, 'Возраст от 14 до 90 лет'),
    goal: z.string().trim().min(10, 'Опишите цель хотя бы одним предложением'),
    hasLimitations: z
      .string()
      .refine((v) => v === 'no' || v === 'yes', 'Отметьте, есть ли ограничения'),
    limitations: z.string().trim(),
    experience: z.string().refine((v) => v in EXPERIENCE_LABELS, 'Выберите опыт тренировок'),
    currentDiet: z.string().trim().min(1, 'Опишите текущий рацион').max(1000),
  })
  .refine((d) => d.hasLimitations !== 'yes' || d.limitations.length >= 3, {
    path: ['limitations'],
    message: 'Опишите ограничения: тренер учтёт их в плане',
  });

export const measurementsSchema = z.object({
  weight: requiredNumber('вес', RANGES.weight),
  height: requiredNumber('рост', RANGES.height),
  waist: requiredNumber('обхват талии', RANGES.waist),
  hips: requiredNumber('обхват бёдер', RANGES.hips),
  chest: requiredNumber('обхват груди', RANGES.chest),
  arm: requiredNumber('обхват руки', RANGES.arm),
  leg: requiredNumber('обхват ноги', RANGES.leg),
});

export const STEP_SCHEMAS = [accountSchema, profileSchema, measurementsSchema] as const;

export type SignupValues = z.input<typeof accountSchema> &
  z.input<typeof profileSchema> &
  z.input<typeof measurementsSchema>;

export const STEP_FIELDS = [
  ['firstName', 'lastName', 'email', 'phone', 'password', 'passwordRepeat'],
  ['age', 'goal', 'hasLimitations', 'limitations', 'experience', 'currentDiet'],
  ['weight', 'height', 'waist', 'hips', 'chest', 'arm', 'leg'],
] as const satisfies ReadonlyArray<ReadonlyArray<keyof SignupValues>>;

export const signupDefaults: SignupValues = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  passwordRepeat: '',
  age: '',
  goal: '',
  hasLimitations: '',
  limitations: '',
  experience: '',
  currentDiet: '',
  weight: '',
  height: '',
  waist: '',
  hips: '',
  chest: '',
  arm: '',
  leg: '',
};
