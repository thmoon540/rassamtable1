// Fix: Provide full content for the ScheduleGenerator component module to resolve import errors.
import React, { useState, useEffect, useMemo } from 'react';
import { useSchoolContext } from '../context/SchoolContext';
import { generateSchedulePrompt } from '../services/geminiService';
import { validateData, ValidationResult } from '../services/validationService';
import { Schedule, Teacher, Subject, Resource, TeacherConstraint } from '../types';
import { ExportIcon } from './Icons';

// Fix: Declare XLSX as a global variable to handle its loading from a CDN.
declare var XLSX: any;

const days = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"];
const periods = Array.from({ length: 7 }, (_, i) => i + 1);
const MAX_PERIODS_PER_TEACHER = 24;

interface DraggedItem {
    fromClassName: string;
    fromDay: string;
    fromPeriod: number;
    content: string;
}

export default function ScheduleGenerator() {
    const { profile, teachers, classes, subjects, assignments, apiKey, resources, teacherConstraints } = useSchoolContext();
    const [schedule, setSchedule] = useState<Schedule | null>(() => {
        const savedSchedule = localStorage.getItem('school_schedule');
        try {
            return savedSchedule ? JSON.parse(savedSchedule) : null;
        } catch {
            return null;
        }
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);

    const [semester, setSemester] = useState('الأول');
    const [academicYear, setAcademicYear] = useState('1446');

    // Drag and Drop State
    const [draggedItem, setDraggedItem] = useState<DraggedItem | null>(null);
    const [dropTargets, setDropTargets] = useState<Record<string, boolean>>({});

    useEffect(() => {
        if (schedule) {
            localStorage.setItem('school_schedule', JSON.stringify(schedule));
        }
    }, [schedule]);
    
    const runValidation = () => {
        const result = validateData({ teachers, classes, subjects, assignments });
        setValidationResult(result);
        return result.isValid;
    };

    const handleGenerateSchedule = async () => {
        if (!runValidation()) {
             setError("توجد مشاكل في البيانات المدخلة. يرجى مراجعة التقرير أدناه.");
            return;
        }
        setIsLoading(true);
        setError(null);
        setSchedule(null);

        if (!apiKey) {
            setError("مفتاح API غير موجود. يرجى إضافته في صفحة 'الإعدادات' لتتمكن من توليد الجدول.");
            setIsLoading(false);
            return;
        }

        try {
            const scheduleData = { teachers, classes, subjects, assignments, resources, teacherConstraints };
            const scheduleString = await generateSchedulePrompt(scheduleData, apiKey);
            const parsedSchedule = JSON.parse(scheduleString);
            setSchedule(parsedSchedule);
        } catch (err) {
            console.error("Schedule generation failed:", err);
            setError(err instanceof Error ? err.message : "فشل توليد الجدول. يرجى المحاولة مرة أخرى.");
        } finally {
            setIsLoading(false);
        }
    };
    
    // --- START DRAG AND DROP LOGIC ---

    const sessionInfoCache = useMemo(() => {
        const cache = new Map<string, { teacher: Teacher | undefined, subject: Subject | undefined }>();
        assignments.forEach(a => {
            const teacher = teachers.find(t => t.id === a.teacherId);
            const subject = subjects.find(s => s.id === a.subjectId);
            if (teacher && subject) {
                cache.set(`${subject.name} (${teacher.name})`, { teacher, subject });
            }
        });
        return cache;
    }, [assignments, teachers, subjects]);

    const getSessionInfo = (content: string) => {
        return sessionInfoCache.get(content);
    };

    const handleDragStart = (e: React.DragEvent<HTMLTableCellElement>, fromClassName: string, fromDay: string, fromPeriod: number) => {
        const content = schedule?.[fromClassName]?.[fromDay]?.[fromPeriod - 1];
        if (!content || content === '---') {
            e.preventDefault();
            return;
        }
        const item = { fromClassName, fromDay, fromPeriod, content };
        setDraggedItem(item);
        
        // --- Calculate valid drop targets ---
        const newDropTargets: Record<string, boolean> = {};
        if (!schedule) return;

        const sessionInfo = getSessionInfo(content);
        if (!sessionInfo?.teacher || !sessionInfo?.subject) return;

        const currentTeacher = sessionInfo.teacher;
        const currentResource = resources.find(r => r.id === sessionInfo.subject.resourceId);

        Object.keys(schedule).forEach(className => {
            days.forEach(day => {
                periods.forEach(period => {
                    const targetCell = schedule[className][day][period - 1];
                    if (targetCell && targetCell !== '---') {
                        newDropTargets[`${className}-${day}-${period}`] = false; // Occupied
                        return;
                    }
                    
                    // Conflict checks
                    let isConflict = false;
                    // 1. Teacher conflict
                    for (const cName in schedule) {
                        const sessionContent = schedule[cName][day][period-1];
                        if (sessionContent && sessionContent !== '---' && sessionContent.includes(`(${currentTeacher.name})`)) {
                            isConflict = true;
                            break;
                        }
                    }
                    if (isConflict) { newDropTargets[`${className}-${day}-${period}`] = false; return; }

                    // 2. Resource conflict
                    if (currentResource) {
                        for (const cName in schedule) {
                           const sessionContent = schedule[cName][day][period-1];
                           if(sessionContent && sessionContent !== '---') {
                               const otherSessionInfo = getSessionInfo(sessionContent);
                               if(otherSessionInfo?.subject?.resourceId === currentResource.id) {
                                   isConflict = true;
                                   break;
                               }
                           }
                        }
                    }
                     if (isConflict) { newDropTargets[`${className}-${day}-${period}`] = false; return; }
                     
                    // 3. Teacher constraint conflict
                    const hasConstraint = teacherConstraints.some(c => c.teacherId === currentTeacher.id && c.day === day && c.period === period);
                    if(hasConstraint) {
                        newDropTargets[`${className}-${day}-${period}`] = false; return;
                    }

                    newDropTargets[`${className}-${day}-${period}`] = true; // Valid
                });
            });
        });
        setDropTargets(newDropTargets);
    };

    const handleDragOver = (e: React.DragEvent<HTMLTableCellElement>) => {
        e.preventDefault(); // Necessary to allow dropping
    };

    const handleDrop = (toClassName: string, toDay: string, toPeriod: number) => {
        if (!draggedItem || !schedule) return;
        
        const { fromClassName, fromDay, fromPeriod, content } = draggedItem;

        // Check if the drop target is valid
        if (!dropTargets[`${toClassName}-${toDay}-${toPeriod}`]) {
            return; // Invalid drop
        }

        // Create a deep copy of the schedule to modify
        const newSchedule = JSON.parse(JSON.stringify(schedule));
        
        // Empty the source cell
        newSchedule[fromClassName][fromDay][fromPeriod - 1] = '---';
        // Fill the target cell
        newSchedule[toClassName][toDay][toPeriod - 1] = content;
        
        setSchedule(newSchedule);
    };
    
    const handleDragEnd = () => {
        setDraggedItem(null);
        setDropTargets({});
    };
    
    // --- END DRAG AND DROP LOGIC ---


    // --- START EXPORT LOGIC ---
    const handleExport = async (format: 'classes' | 'teachers' | 'master_classes' | 'master_teachers_horizontal') => {
        // @ts-ignore
        if (typeof XLSX === 'undefined' || !schedule) return;

        const wb = XLSX.utils.book_new();
        const timestamp = new Date().toLocaleString('ar-SA');
        const header = `جدول الحصص الأسبوعي للفصل الدراسي ${semester} للعام ${academicYear} هـ`;
        const footer = `مدير المدرسة: ${profile?.principalName || 'غير محدد'} | تاريخ التصدير: ${timestamp}`;

        if (format === 'classes') {
            Object.entries(schedule).forEach(([className, classSchedule]) => {
                const ws_data = [
                    [header],
                    [],
                    ["الحصة", ...days],
                    ...periods.map(p => [
                        `الحصة ${p}`,
                        ...days.map(d => classSchedule[d]?.[p - 1] || '---')
                    ]),
                    [],
                    [footer]
                ];
                const ws = XLSX.utils.aoa_to_sheet(ws_data);
                XLSX.utils.book_append_sheet(wb, ws, className.substring(0, 31));
            });
        }
        
        if (format === 'master_teachers_horizontal') {
            const data: any[][] = [];
            const headerRow1: string[] = ["المعلم", "التخصص"];
            const headerRow2: string[] = ["", ""];
            
            days.forEach(day => {
                headerRow1.push(day);
                for(let i = 1; i < periods.length; i++) headerRow1.push(""); // Merge cells
                periods.forEach(p => headerRow2.push(`ح${p}`));
            });
            data.push(headerRow1, headerRow2);

            teachers.forEach(teacher => {
                const row = [teacher.name, teacher.specialization];
                days.forEach(day => {
                    periods.forEach(period => {
                        let session = "";
                        for (const className in schedule) {
                            const cellContent = schedule[className][day][period-1];
                            if (cellContent && cellContent.includes(`(${teacher.name})`)) {
                                const subjectName = cellContent.split(' (')[0];
                                session = `${subjectName} - ${className}`;
                                break;
                            }
                        }
                        row.push(session || "---");
                    });
                });
                data.push(row);
            });
            
            const ws = XLSX.utils.aoa_to_sheet([
                [header],
                [],
                ...data,
                [],
                [footer]
            ]);
            // Merging logic would be complex, requires pro version or manual styling.
            // This structure is the best we can do with the community version.
            XLSX.utils.book_append_sheet(wb, ws, "الجدول العام للمعلمين");
        }


        XLSX.writeFile(wb, `جدول_المدرسة_${format}_${Date.now()}.xlsx`);
    };
    // --- END EXPORT LOGIC ---
    
    return (
        <div className="space-y-8">
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-gray-800 dark:text-white">توليد وتعديل الجدول</h2>
                    <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
                        إنشاء جدول دراسي متوازن، ثم تعديله مباشرة بالسحب والإفلات.
                    </p>
                </div>
                <div className="flex items-center gap-4">
                     <button
                        onClick={handleGenerateSchedule}
                        disabled={isLoading}
                        className="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors disabled:bg-gray-400 disabled:cursor-wait font-semibold"
                    >
                        {isLoading ? '...جاري التوليد' : 'ابدأ توليد الجدول'}
                    </button>
                </div>
            </header>

            {!validationResult?.isValid && (
                <div className="bg-yellow-50 dark:bg-gray-800 border-r-4 border-yellow-400 p-4 rounded-md shadow-md">
                    <h3 className="font-bold text-yellow-800 dark:text-yellow-300">تقرير جودة البيانات</h3>
                    <p className="text-sm text-yellow-700 dark:text-yellow-400">تم العثور على المشاكل التالية. يوصى بحلها قبل توليد الجدول للحصول على أفضل النتائج.</p>
                    <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
                        {validationResult?.errors.map((e, i) => <li key={i} className="text-red-600 dark:text-red-400">{e}</li>)}
                        {validationResult?.warnings.map((w, i) => <li key={i} className="text-yellow-700 dark:text-yellow-500">{w}</li>)}
                    </ul>
                </div>
            )}
            
            {error && (
                <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4" role="alert">
                    <p className="font-bold">خطأ</p>
                    <p>{error}</p>
                </div>
            )}

            {isLoading && (
                 <div className="flex flex-col items-center justify-center p-10 bg-white dark:bg-gray-800 rounded-lg shadow-md">
                    <div className="w-16 h-16 border-4 border-blue-500 border-dashed rounded-full animate-spin"></div>
                    <p className="mt-4 text-lg font-semibold text-gray-700 dark:text-gray-300">
                        يقوم الذكاء الاصطناعي ببناء الجدول...
                    </p>
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                        قد تستغرق هذه العملية دقيقة أو أكثر حسب حجم البيانات والقيود.
                    </p>
                </div>
            )}

            {schedule && (
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <div className="flex flex-wrap justify-between items-center mb-4 gap-4">
                         <div className="flex items-center gap-4">
                            <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-200">الجدول الدراسي النهائي</h3>
                            <div className="relative group">
                                <button className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors flex items-center gap-2">
                                    <ExportIcon className="w-5 h-5"/>
                                    تصدير
                                </button>
                                <div className="absolute z-10 hidden group-hover:block bg-white dark:bg-gray-700 shadow-lg rounded-md mt-2 py-1 w-64 border dark:border-gray-600 right-0">
                                    <a onClick={() => handleExport('classes')} className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer">تصدير جداول الفصول (ملف واحد)</a>
                                    <a onClick={() => handleExport('master_teachers_horizontal')} className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer">الجدول العام للمعلمين (عرض أفقي)</a>
                                </div>
                            </div>
                         </div>
                         <div className="flex items-center gap-2 text-sm">
                            <label htmlFor="semester" className="dark:text-gray-300">الفصل:</label>
                             <input type="text" id="semester" value={semester} onChange={e => setSemester(e.target.value)} className="w-20 px-2 py-1 border rounded-md dark:bg-gray-700 dark:border-gray-600"/>
                            <label htmlFor="academicYear" className="dark:text-gray-300">للعام:</label>
                             <input type="text" id="academicYear" value={academicYear} onChange={e => setAcademicYear(e.target.value)} className="w-20 px-2 py-1 border rounded-md dark:bg-gray-700 dark:border-gray-600"/>
                             <span className="dark:text-gray-300">هـ</span>
                         </div>
                    </div>

                    <div>
                        {Object.entries(schedule).map(([className, classSchedule]) => (
                            <div key={className} className="mb-8 page-break">
                                <h2 className="text-2xl font-bold text-center mb-4 text-gray-800 dark:text-white">{`جدول حصص فصل: ${className}`}</h2>
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 border border-gray-200 dark:border-gray-700 table-fixed">
                                        <thead className="bg-gray-50 dark:bg-gray-700">
                                            <tr>
                                                <th className="w-28 px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider border-l dark:border-gray-600">الحصة</th>
                                                {days.map(day => (
                                                    <th key={day} className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider border-l dark:border-gray-600">{day}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                            {periods.map(period => (
                                                <tr key={period}>
                                                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white border-l dark:border-gray-600 text-center">{`الحصة ${period}`}</td>
                                                    {days.map(day => {
                                                        const content = classSchedule[day]?.[period - 1] || '---';
                                                        const isDraggable = content !== '---';
                                                        const isDropTarget = dropTargets[`${className}-${day}-${period}`];
                                                        return (
                                                        <td 
                                                            key={`${day}-${period}`}
                                                            draggable={isDraggable}
                                                            onDragStart={(e) => handleDragStart(e, className, day, period)}
                                                            onDragOver={handleDragOver}
                                                            onDrop={() => handleDrop(className, day, period)}
                                                            onDragEnd={handleDragEnd}
                                                            className={`px-2 py-3 text-center whitespace-normal text-sm text-gray-600 dark:text-gray-300 border-l dark:border-gray-600 transition-colors duration-200
                                                                ${isDraggable ? 'cursor-grab' : ''}
                                                                ${draggedItem && (isDropTarget === true ? 'bg-green-200 dark:bg-green-800' : isDropTarget === false ? 'bg-red-200 dark:bg-red-800' : '')}
                                                            `}
                                                        >
                                                            {content}
                                                        </td>
                                                    )})}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {!isLoading && !schedule && !error && (
                 <div className="text-center p-10 bg-white dark:bg-gray-800 rounded-lg shadow-md">
                     <button onClick={runValidation} className="text-blue-600 dark:text-blue-400 underline">
                         انقر هنا للتحقق من جودة البيانات قبل التوليد.
                     </button>
                </div>
            )}
        </div>
    );
}