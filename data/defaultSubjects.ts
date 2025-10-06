import { Subject } from '../types';

// We omit 'id' because it will be generated when the subject is added.
type DefaultSubject = Omit<Subject, 'id'>;

export const defaultSubjects: DefaultSubject[] = [
  { name: 'القرآن الكريم', periodsPerWeek: 4 },
  { name: 'التربية الإسلامية', periodsPerWeek: 2 },
  { name: 'اللغة العربية', periodsPerWeek: 5 },
  { name: 'الرياضيات', periodsPerWeek: 4 },
  { name: 'الفيزياء', periodsPerWeek: 3 },
  { name: 'الكيمياء', periodsPerWeek: 3 },
  { name: 'الأحياء', periodsPerWeek: 3 },
  { name: 'اللغة الإنجليزية', periodsPerWeek: 4 },
  { name: 'الحاسب الآلي', periodsPerWeek: 2 },
  { name: 'التاريخ', periodsPerWeek: 2 },
  { name: 'الجغرافيا', periodsPerWeek: 2 },
  { name: 'التربية الفنية', periodsPerWeek: 1 },
  { name: 'التربية البدنية', periodsPerWeek: 1 },
];
