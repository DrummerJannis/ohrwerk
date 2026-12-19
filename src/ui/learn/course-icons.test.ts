import { GraduationCap } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { COURSES } from '@/content/courses';
import { courseIcon } from './course-icons';

describe('Kurssymbole', () => {
  it('jeder Kurs hat ein eigenes Symbol', () => {
    const icons = COURSES.map((c) => courseIcon(c.id));
    expect(icons).not.toContain(GraduationCap);
    expect(new Set(icons).size).toBe(COURSES.length);
  });

  it('unbekannte Kurse bekommen das allgemeine Symbol', () => {
    expect(courseIcon('gibt-es-nicht')).toBe(GraduationCap);
  });
});
