import type { BadgeTone } from '@/shared/ui';
import type { CourseLevel, PartnerStudentStatus } from '@/core/types/models';

export const COURSE_LEVELS: CourseLevel[] = ['beginner', 'intermediate', 'advanced'];

export const partnerStudentTone: Record<PartnerStudentStatus, BadgeTone> = {
  new: 'blue',
  enrolled: 'green',
  rejected: 'gray',
};

export const formatTjs = (n: number) => `${n.toLocaleString('ru-RU')} TJS`;
