export interface Teacher {
    id: string;
    name: string;
    specialization: string;
}

export interface Class {
    id: string;
    name: string;
}

export interface Subject {
    id: string;
    name: string;
    periodsPerWeek: number;
    resourceId?: string;
}

export interface Assignment {
    id: string;
    teacherId: string;
    classId: string;
    subjectId: string;
}

export interface Resource {
    id: string;
    name: string;
}

export interface TeacherConstraint {
    teacherId: string;
    day: string;
    period: number;
}

export interface SchoolProfile {
    educationDepartment: string;
    schoolName: string;
    schoolGender: 'بنين' | 'بنات';
    principalName: string;
    ministryId: string;
    contactNumber: string;
    email: string;
}

export interface Schedule {
    [className: string]: {
        [day: string]: string[]; // Array of 7 strings for 7 periods
    };
}
