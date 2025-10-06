import { Teacher, Class, Subject, Assignment } from '../types';

const REQUIRED_PERIODS_PER_WEEK = 35; // 5 days * 7 periods
const MAX_PERIODS_PER_TEACHER = 24;

interface ValidationData {
    teachers: Teacher[];
    classes: Class[];
    subjects: Subject[];
    assignments: Assignment[];
}

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
}

export function validateData(data: ValidationData): ValidationResult {
    const { teachers, classes, subjects, assignments } = data;
    const errors: string[] = [];
    const warnings: string[] = [];
    
    // --- Teacher Load Validation ---
    const teacherLoads = new Map<string, number>();
    assignments.forEach(a => {
        const subject = subjects.find(s => s.id === a.subjectId);
        if (subject) {
            teacherLoads.set(a.teacherId, (teacherLoads.get(a.teacherId) || 0) + subject.periodsPerWeek);
        }
    });

    teachers.forEach(teacher => {
        const load = teacherLoads.get(teacher.id) || 0;
        if (load > MAX_PERIODS_PER_TEACHER) {
            errors.push(`المعلم "${teacher.name}" تجاوز الحد الأقصى للنصاب (${load}/${MAX_PERIODS_PER_TEACHER}).`);
        }
        if (load === 0) {
            warnings.push(`المعلم "${teacher.name}" لم يسند له أي حصص.`);
        }
    });

    // --- Class Period Validation ---
    const classLoads = new Map<string, number>();
     assignments.forEach(a => {
        const subject = subjects.find(s => s.id === a.subjectId);
        if (subject) {
            classLoads.set(a.classId, (classLoads.get(a.classId) || 0) + subject.periodsPerWeek);
        }
    });
    
    classes.forEach(c => {
        const load = classLoads.get(c.id) || 0;
        if (load !== REQUIRED_PERIODS_PER_WEEK) {
            warnings.push(`مجموع الحصص الأسبوعية للفصل "${c.name}" هو ${load} حصة، والمطلوب هو ${REQUIRED_PERIODS_PER_WEEK} حصة.`);
        }
    });
    if (classes.length === 0) {
        errors.push("لم يتم إضافة أي فصول دراسية.");
    }

    // --- Subject Assignment Validation ---
    const assignedSubjectIds = new Set(assignments.map(a => a.subjectId));
    subjects.forEach(subject => {
        if (!assignedSubjectIds.has(subject.id)) {
            warnings.push(`المادة "${subject.name}" لم يتم إسنادها لأي فصل.`);
        }
    });
    if (subjects.length === 0) {
        errors.push("لم يتم إضافة أي مواد دراسية.");
    }

    // --- General Data Checks ---
    if (teachers.length === 0) {
        errors.push("لم يتم إضافة أي معلمين.");
    }
    if (assignments.length === 0) {
        errors.push("لم يتم إسناد أي مواد للمعلمين.");
    }


    return {
        isValid: errors.length === 0,
        errors,
        warnings
    };
}
