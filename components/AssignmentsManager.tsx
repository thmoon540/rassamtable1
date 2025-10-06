import React, { useState, useMemo } from 'react';
import { useSchoolContext } from '../context/SchoolContext';
import { Assignment, Subject } from '../types';
import { TrashIcon } from './Icons';

const MAX_PERIODS_PER_TEACHER = 24;

export default function AssignmentsManager() {
    const { teachers, classes, subjects, assignments, setAssignments } = useSchoolContext();
    const [activeTeacherId, setActiveTeacherId] = useState('');
    const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
    const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
    const [error, setError] = useState('');
    const [showAllSubjects, setShowAllSubjects] = useState(false);

    const teacherLoads = useMemo(() => {
        const loads = new Map<string, number>();
        teachers.forEach(t => loads.set(t.id, 0));
        assignments.forEach(a => {
            const subject = subjects.find(s => s.id === a.subjectId);
            if (subject) {
                const currentLoad = loads.get(a.teacherId) || 0;
                loads.set(a.teacherId, currentLoad + subject.periodsPerWeek);
            }
        });
        return loads;
    }, [assignments, teachers, subjects]);

    // Memoize a map of assigned subjects for quick lookups
    const assignedSubjectsMap = useMemo(() => {
        const map = new Map<string, { teacherId: string; teacherName: string }>();
        for (const assignment of assignments) {
            const teacher = teachers.find(t => t.id === assignment.teacherId);
            if (teacher) {
                map.set(`${assignment.classId}-${assignment.subjectId}`, {
                    teacherId: teacher.id,
                    teacherName: teacher.name,
                });
            }
        }
        return map;
    }, [assignments, teachers]);
    
    const unassignedSubjectsByClass = useMemo(() => {
        const assignedSet = new Set(assignments.map(a => `${a.classId}-${a.subjectId}`));
        const result = new Map<string, { id: string, name: string, subjects: Subject[] }>();

        classes.forEach(c => {
            const unassigned: Subject[] = [];
            subjects.forEach(s => {
                if (!assignedSet.has(`${c.id}-${s.id}`)) {
                    unassigned.push(s);
                }
            });
            if (unassigned.length > 0) {
                result.set(c.id, { id: c.id, name: c.name, subjects: unassigned });
            }
        });

        return result;
    }, [assignments, classes, subjects]);


    const handleMultiSelectChange = (setter: React.Dispatch<React.SetStateAction<string[]>>) => (e: React.ChangeEvent<HTMLSelectElement>) => {
        // Fix: Explicitly type `option` as HTMLOptionElement to resolve property access errors.
        const options = Array.from(e.target.options)
            .filter((option: HTMLOptionElement) => option.selected)
            .map((option: HTMLOptionElement) => option.value);
        setter(options);
    };

    const newAssignmentLoad = useMemo(() => {
        if (selectedClassIds.length === 0 || selectedSubjectIds.length === 0) return 0;

        const totalPeriodsForSelectedSubjects = selectedSubjectIds.reduce((total, subjectId) => {
            const subject = subjects.find(s => s.id === subjectId);
            return total + (subject?.periodsPerWeek || 0);
        }, 0);

        return totalPeriodsForSelectedSubjects * selectedClassIds.length;

    }, [selectedSubjectIds, selectedClassIds, subjects]);

    const handleBulkAddAssignment = () => {
        setError('');

        if (!activeTeacherId || selectedClassIds.length === 0 || selectedSubjectIds.length === 0) {
            setError('الرجاء اختيار المعلم، وفصل واحد ومادة واحدة على الأقل.');
            return;
        }

        const currentLoad = teacherLoads.get(activeTeacherId) || 0;
        if (currentLoad + newAssignmentLoad > MAX_PERIODS_PER_TEACHER) {
            setError(`لا يمكن إسناد المواد. نصاب المعلم سيتجاوز ${MAX_PERIODS_PER_TEACHER} حصة.`);
            return;
        }
        
        const newAssignments: Assignment[] = [];
        
        for (const classId of selectedClassIds) {
            for (const subjectId of selectedSubjectIds) {
                 if (assignedSubjectsMap.has(`${classId}-${subjectId}`)) {
                    const className = classes.find(c => c.id === classId)?.name || '';
                    const subjectName = subjects.find(s => s.id === subjectId)?.name || '';
                    setError(`خطأ: المادة "${subjectName}" مسندة بالفعل للفصل "${className}". لا يمكن الإسناد المزدوج.`);
                    return; // Stop the whole process if one conflict is found
                }
                newAssignments.push({
                    id: crypto.randomUUID(),
                    teacherId: activeTeacherId,
                    classId,
                    subjectId,
                });
            }
        }
        
        setAssignments(prev => [...prev, ...newAssignments]);
        setSelectedClassIds([]);
        setSelectedSubjectIds([]);
    };
    
    const handleDeleteAssignment = (id: string) => {
        setAssignments(assignments.filter(a => a.id !== id));
    };
    
    const getNameById = <T extends {id: string, name: string}>(items: T[], id: string) => items.find(item => item.id === id)?.name || 'غير معروف';
    
    const activeTeacher = teachers.find(t => t.id === activeTeacherId);
    const activeTeacherLoad = activeTeacherId ? teacherLoads.get(activeTeacherId) || 0 : 0;
    
    const availableSubjects = useMemo(() => {
        if (!activeTeacher) return [];
        if (showAllSubjects) return subjects;

        const specialization = activeTeacher.specialization.trim();
        if (!specialization) return subjects; // Show all if teacher has no specialization

        return subjects.filter(subject => subject.name.includes(specialization));
    }, [activeTeacher, subjects, showAllSubjects]);


    return (
        <div className="space-y-8">
            <header>
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white">إسناد المواد للمعلمين</h2>
                <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">ربط المعلمين بالمواد والفصول الدراسية وحساب أنصبتهم.</p>
            </header>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold mb-4 text-gray-700 dark:text-gray-200">إسناد جديد</h3>
                <div className="space-y-4">
                     <div>
                        <label htmlFor="teacher-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300">1. اختر معلمًا لبدء الإسناد</label>
                        <select
                            id="teacher-select"
                            value={activeTeacherId}
                            onChange={e => {
                                setActiveTeacherId(e.target.value);
                                setError('');
                                setSelectedClassIds([]);
                                setSelectedSubjectIds([]);
                                setShowAllSubjects(false);
                            }}
                            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        >
                            <option value="">-- حدد معلم --</option>
                            {teachers.map(t => <option key={t.id} value={t.id}>{t.name} (النصاب الحالي: {teacherLoads.get(t.id) || 0})</option>)}
                        </select>
                    </div>

                    {activeTeacher && (
                        <div className="p-4 border-t dark:border-gray-700 space-y-4">
                            <p className="text-md font-medium text-gray-800 dark:text-gray-200">2. حدد الفصول والمواد للمعلم: <span className="font-bold text-blue-600 dark:text-blue-400">{activeTeacher.name}</span></p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label htmlFor="class-multi-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300">الفصول (اختر واحدًا أو أكثر)</label>
                                    <select
                                        id="class-multi-select"
                                        multiple
                                        value={selectedClassIds}
                                        onChange={handleMultiSelectChange(setSelectedClassIds)}
                                        className="mt-1 block w-full h-32 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white p-2"
                                    >
                                        {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <div className="flex justify-between items-center mb-1">
                                        <label htmlFor="subject-multi-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300">المواد (اختر واحدة أو أكثر)</label>
                                        <div className="flex items-center text-sm">
                                            <input
                                                id="show-all-subjects"
                                                type="checkbox"
                                                checked={showAllSubjects}
                                                onChange={e => setShowAllSubjects(e.target.checked)}
                                                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 ml-2"
                                              />
                                            <label htmlFor="show-all-subjects" className="mr-1 text-gray-600 dark:text-gray-400">
                                                عرض خارج التخصص
                                            </label>
                                        </div>
                                    </div>
                                    <select
                                        id="subject-multi-select"
                                        multiple
                                        value={selectedSubjectIds}
                                        onChange={handleMultiSelectChange(setSelectedSubjectIds)}
                                        className="block w-full h-32 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white p-2"
                                    >
                                        {availableSubjects.map(subject => {
                                            const assignmentInfo = selectedClassIds
                                                .map(classId => assignedSubjectsMap.get(`${classId}-${subject.id}`))
                                                .find(info => info !== undefined);

                                            const isDisabled = !!assignmentInfo;
                                            const title = isDisabled ? `مسندة بالفعل لـ: ${assignmentInfo.teacherName}` : ``;

                                            return (
                                                <option key={subject.id} value={subject.id} disabled={isDisabled} title={title} className={`${isDisabled ? 'bg-gray-200 dark:bg-gray-600 text-gray-400 dark:text-gray-500' : ''}`}>
                                                    {subject.name} ({subject.periodsPerWeek} حصص) {isDisabled ? ` (${assignmentInfo.teacherName})` : ''}
                                                </option>
                                            );
                                        })}
                                    </select>
                                </div>
                            </div>
                            
                            {newAssignmentLoad > 0 && (
                                <div className="p-3 bg-blue-50 dark:bg-gray-900/50 rounded-md text-sm border border-blue-200 dark:border-blue-800">
                                    <p className="font-semibold text-blue-800 dark:text-blue-300">ملخص الإسناد:</p>
                                    <ul className="list-disc list-inside mt-1 space-y-1">
                                        <li>الحصص الجديدة: <span className="font-bold">{newAssignmentLoad}</span> حصة</li>
                                        <li>النصاب الإجمالي سيصبح: <span className={`font-bold ${activeTeacherLoad + newAssignmentLoad > MAX_PERIODS_PER_TEACHER ? 'text-red-500' : 'text-green-500'}`}>{activeTeacherLoad + newAssignmentLoad}</span> / {MAX_PERIODS_PER_TEACHER}</li>
                                    </ul>
                                </div>
                            )}

                            {error && <p className="text-sm text-red-600 dark:text-red-400 mt-2">{error}</p>}
                            
                            <button
                                type="button"
                                onClick={handleBulkAddAssignment}
                                disabled={selectedClassIds.length === 0 || selectedSubjectIds.length === 0}
                                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                            >
                                إسناد المواد المحددة
                            </button>
                        </div>
                    )}
                </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <h3 className="text-xl font-semibold mb-4 text-gray-700 dark:text-gray-200">الإسنادات الحالية</h3>
                     <div className="overflow-x-auto max-h-96">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                           <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0">
                                <tr>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">المعلم</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">المادة</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">الفصل</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"></th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {assignments.length > 0 ? assignments.map(a => (
                                    <tr key={a.id}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{getNameById(teachers, a.teacherId)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{getNameById(subjects, a.subjectId)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{getNameById(classes, a.classId)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                            <button onClick={() => handleDeleteAssignment(a.id)} className="text-red-600 hover:text-red-900"><TrashIcon className="w-5 h-5"/></button>
                                        </td>
                                    </tr>
                                )) : (
                                <tr>
                                    <td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">لا توجد إسنادات بعد.</td>
                                </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <h3 className="text-xl font-semibold mb-4 text-gray-700 dark:text-gray-200">نصاب المعلمين</h3>
                    <div className="space-y-4 max-h-96 overflow-y-auto">
                        {teachers.map(teacher => {
                            const load = teacherLoads.get(teacher.id) || 0;
                            const percentage = (load / MAX_PERIODS_PER_TEACHER) * 100;
                            const isOverloaded = load > MAX_PERIODS_PER_TEACHER;
                            return (
                                <div key={teacher.id}>
                                    <div className="flex justify-between mb-1">
                                        <span className="text-base font-medium text-gray-700 dark:text-white">{teacher.name}</span>
                                        <span className={`text-sm font-medium ${isOverloaded ? 'text-red-700 dark:text-red-500' : 'text-blue-700 dark:text-blue-500'}`}>{load} / {MAX_PERIODS_PER_TEACHER} حصة</span>
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                                        <div className={`${isOverloaded ? 'bg-red-600' : 'bg-blue-600'} h-2.5 rounded-full`} style={{ width: `${Math.min(percentage, 100)}%` }}></div>
                                    </div>
                                </div>
                            );
                        })}
                         {teachers.length === 0 && <p className="text-center text-sm text-gray-500 dark:text-gray-400">أضف معلمين لعرض نصابهم.</p>}
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md mt-8">
                <h3 className="text-xl font-semibold mb-4 text-gray-700 dark:text-gray-200">المواد غير المسندة لكل فصل (الشُعب)</h3>
                {unassignedSubjectsByClass.size > 0 ? (
                    <div className="space-y-4 max-h-96 overflow-y-auto pr-4">
                        {/* Fix: Explicitly type `classData` to resolve property access errors. */}
                        {Array.from(unassignedSubjectsByClass.values()).map((classData: { id: string; name: string; subjects: Subject[] }) => (
                            <div key={classData.id}>
                                <h4 className="font-semibold text-gray-800 dark:text-gray-200">{classData.name}</h4>
                                <ul className="list-disc list-inside mt-2 space-y-1 text-sm text-gray-600 dark:text-gray-400">
                                    {classData.subjects.map(subject => (
                                        <li key={subject.id}>{subject.name} ({subject.periodsPerWeek} حصص)</li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-center text-sm text-gray-500 dark:text-gray-400">
                        جميع المواد مسندة لجميع الفصول.
                    </p>
                )}
            </div>
        </div>
    );
}