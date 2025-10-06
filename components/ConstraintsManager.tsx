import React, { useState } from 'react';
import { useSchoolContext } from '../context/SchoolContext';
import { TeacherConstraint } from '../types';

const days = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"];
const periods = Array.from({ length: 7 }, (_, i) => i + 1);

export default function ConstraintsManager() {
    const { teachers, teacherConstraints, setTeacherConstraints } = useSchoolContext();
    const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');

    const isConstraintSet = (teacherId: string, day: string, period: number) => {
        return teacherConstraints.some(c => c.teacherId === teacherId && c.day === day && c.period === period);
    };

    const handleConstraintToggle = (day: string, period: number) => {
        if (!selectedTeacherId) return;

        const constraintExists = isConstraintSet(selectedTeacherId, day, period);

        if (constraintExists) {
            setTeacherConstraints(prev => prev.filter(c => 
                !(c.teacherId === selectedTeacherId && c.day === day && c.period === period)
            ));
        } else {
            const newConstraint: TeacherConstraint = {
                teacherId: selectedTeacherId,
                day,
                period,
            };
            setTeacherConstraints(prev => [...prev, newConstraint]);
        }
    };

    return (
        <div className="space-y-8">
            <header>
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white">إدارة القيود</h2>
                <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
                    تحديد قواعد وقيود مخصصة لتوجيه الذكاء الاصطناعي عند توليد الجدول.
                </p>
            </header>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold mb-4 text-gray-700 dark:text-gray-200">أوقات عدم تفرغ المعلمين</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                    اختر معلمًا، ثم انقر على الحصص في الجدول أدناه لتحديدها كأوقات غير متاحة لهذا المعلم.
                </p>

                <div className="mb-6">
                    <label htmlFor="teacher-select-constraint" className="block text-sm font-medium text-gray-700 dark:text-gray-300">اختر معلمًا:</label>
                    <select
                        id="teacher-select-constraint"
                        value={selectedTeacherId}
                        onChange={e => setSelectedTeacherId(e.target.value)}
                        className="mt-1 block w-full md:w-1/2 lg:w-1/3 pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    >
                        <option value="">-- حدد معلم --</option>
                        {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                </div>

                {selectedTeacherId && (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 border border-gray-200 dark:border-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th className="px-2 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider border-l dark:border-gray-600">الحصة</th>
                                    {days.map(day => (
                                        <th key={day} className="px-2 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider border-l dark:border-gray-600">{day}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800">
                                {periods.map(period => (
                                    <tr key={period} className="divide-x divide-gray-200 dark:divide-gray-700">
                                        <td className="px-2 py-3 whitespace-nowrap text-center text-sm font-medium text-gray-900 dark:text-white">{`الحصة ${period}`}</td>
                                        {days.map(day => {
                                            const isSet = isConstraintSet(selectedTeacherId, day, period);
                                            return (
                                                <td key={`${day}-${period}`} className="p-0 m-0">
                                                    <button
                                                        onClick={() => handleConstraintToggle(day, period)}
                                                        className={`w-full h-full p-3 text-center text-sm transition-colors duration-200 ${
                                                            isSet 
                                                            ? 'bg-red-500 text-white hover:bg-red-600' 
                                                            : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                                                        }`}
                                                    >
                                                        {isSet ? 'غير متاح' : 'متاح'}
                                                    </button>
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                 {!selectedTeacherId && (
                     <div className="text-center p-10 border-2 border-dashed rounded-lg mt-4">
                         <p className="text-gray-500 dark:text-gray-400">الرجاء اختيار معلم لعرض وتعديل قيود التفرغ الخاصة به.</p>
                     </div>
                 )}
            </div>
        </div>
    );
}
