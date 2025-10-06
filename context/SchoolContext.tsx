import React, { createContext, useState, useContext, ReactNode } from 'react';
import { Teacher, Class, Subject, Assignment, Resource, TeacherConstraint, SchoolProfile } from '../types';

interface SchoolContextType {
    teachers: Teacher[];
    setTeachers: React.Dispatch<React.SetStateAction<Teacher[]>>;
    classes: Class[];
    setClasses: React.Dispatch<React.SetStateAction<Class[]>>;
    subjects: Subject[];
    setSubjects: React.Dispatch<React.SetStateAction<Subject[]>>;
    assignments: Assignment[];
    setAssignments: React.Dispatch<React.SetStateAction<Assignment[]>>;
    resources: Resource[];
    setResources: React.Dispatch<React.SetStateAction<Resource[]>>;
    teacherConstraints: TeacherConstraint[];
    setTeacherConstraints: React.Dispatch<React.SetStateAction<TeacherConstraint[]>>;
    profile: SchoolProfile | null;
    setProfile: React.Dispatch<React.SetStateAction<SchoolProfile | null>>;
    apiKey: string | null;
    setApiKey: React.Dispatch<React.SetStateAction<string | null>>;
    saveAllData: () => boolean;
    clearAllData: () => void;
}

const SchoolContext = createContext<SchoolContextType | undefined>(undefined);

// Helper function to safely load from localStorage
function loadFromLocalStorage<T>(key: string, defaultValue: T): T {
    try {
        const savedData = localStorage.getItem(key);
        return savedData ? JSON.parse(savedData) : defaultValue;
    } catch (error) {
        console.error(`Failed to parse ${key} from localStorage`, error);
        localStorage.removeItem(key); // Clear corrupted data
        return defaultValue;
    }
}


export const SchoolContextProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [teachers, setTeachers] = useState<Teacher[]>(() => loadFromLocalStorage('school_teachers', []));
    const [classes, setClasses] = useState<Class[]>(() => loadFromLocalStorage('school_classes', []));
    const [subjects, setSubjects] = useState<Subject[]>(() => loadFromLocalStorage('school_subjects', []));
    const [assignments, setAssignments] = useState<Assignment[]>(() => loadFromLocalStorage('school_assignments', []));
    const [resources, setResources] = useState<Resource[]>(() => loadFromLocalStorage('school_resources', []));
    const [teacherConstraints, setTeacherConstraints] = useState<TeacherConstraint[]>(() => loadFromLocalStorage('school_teacher_constraints', []));
    const [profile, setProfile] = useState<SchoolProfile | null>(() => loadFromLocalStorage('school_profile', null));
    const [apiKey, setApiKey] = useState<string | null>(() => loadFromLocalStorage('school_api_key', null));

    const saveAllData = (): boolean => {
        try {
            localStorage.setItem('school_teachers', JSON.stringify(teachers));
            localStorage.setItem('school_classes', JSON.stringify(classes));
            localStorage.setItem('school_subjects', JSON.stringify(subjects));
            localStorage.setItem('school_assignments', JSON.stringify(assignments));
            localStorage.setItem('school_resources', JSON.stringify(resources));
            localStorage.setItem('school_teacher_constraints', JSON.stringify(teacherConstraints));
            localStorage.setItem('school_profile', JSON.stringify(profile));
            localStorage.setItem('school_api_key', JSON.stringify(apiKey));
            return true;
        } catch (error) {
            console.error("Failed to save data to localStorage", error);
            return false;
        }
    };
    
    const clearAllData = () => {
        // Clear state
        setTeachers([]);
        setClasses([]);
        setSubjects([]);
        setAssignments([]);
        setResources([]);
        setTeacherConstraints([]);
        setProfile(null);
        setApiKey(null);

        // Clear localStorage
        localStorage.removeItem('school_teachers');
        localStorage.removeItem('school_classes');
        localStorage.removeItem('school_subjects');
        localStorage.removeItem('school_assignments');
        localStorage.removeItem('school_resources');
        localStorage.removeItem('school_teacher_constraints');
        localStorage.removeItem('school_profile');
        localStorage.removeItem('school_api_key'); 
        localStorage.removeItem('school_schedule'); // Also clear any saved schedule
    };

    return (
        <SchoolContext.Provider value={{ 
            teachers, setTeachers, 
            classes, setClasses, 
            subjects, setSubjects, 
            assignments, setAssignments, 
            resources, setResources,
            teacherConstraints, setTeacherConstraints,
            profile, setProfile,
            apiKey, setApiKey,
            saveAllData,
            clearAllData
        }}>
            {children}
        </SchoolContext.Provider>
    );
};

export const useSchoolContext = () => {
    const context = useContext(SchoolContext);
    if (!context) {
        throw new Error('useSchoolContext must be used within a SchoolContextProvider');
    }
    return context;
};