import React, { useState, useRef } from 'react';
import { useSchoolContext } from '../context/SchoolContext';
import { Teacher } from '../types';
import { TrashIcon } from './Icons';

// Fix: Declare XLSX as a global variable to handle its loading from a CDN.
declare var XLSX: any;

export default function TeachersManager() {
    const { teachers, setTeachers } = useSchoolContext();
    const [name, setName] = useState('');
    const [specialization, setSpecialization] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleAddTeacher = (e: React.FormEvent) => {
        e.preventDefault();
        if (name && specialization) {
            const newTeacher: Teacher = {
                id: crypto.randomUUID(),
                name,
                specialization,
            };
            setTeachers([...teachers, newTeacher]);
            setName('');
            setSpecialization('');
        }
    };
    
    const handleDeleteTeacher = (id: string) => {
        setTeachers(teachers.filter(teacher => teacher.id !== id));
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        event.target.value = '';

        // @ts-ignore - XLSX is loaded from CDN
        if (typeof XLSX === 'undefined') {
            alert('خطأ: مكتبة قراءة الملفات لم يتم تحميلها.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = e.target?.result;
                // @ts-ignore
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                
                // Convert sheet to an array of arrays, ignoring headers.
                // @ts-ignore
                const rows: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, blankrows: false });

                if (rows.length < 2) { // Must have at least one data row after the header.
                    alert('الملف فارغ أو لا يحتوي على بيانات. يجب أن يحتوي على صف واحد على الأقل للمعلمين بعد صف العناوين.');
                    return;
                }
                
                // Skip header row (index 0)
                const dataRows = rows.slice(1);

                const existingTeacherNames = new Set(teachers.map(t => t.name.trim().toLowerCase()));
                const newTeachers: Teacher[] = [];

                dataRows.forEach((row) => {
                    const teacherName = row[0]?.toString().trim(); // Data from the first column
                    const teacherSpec = row[1]?.toString().trim(); // Data from the second column

                    if (!teacherName || !teacherSpec) return; // Skip incomplete rows
                    if (existingTeacherNames.has(teacherName.toLowerCase())) return; // Skip duplicates

                    newTeachers.push({
                        id: crypto.randomUUID(),
                        name: teacherName,
                        specialization: teacherSpec
                    });
                    existingTeacherNames.add(teacherName.toLowerCase());
                });

                if (newTeachers.length > 0) {
                    setTeachers(prev => [...prev, ...newTeachers]);
                    alert(`تم استيراد ${newTeachers.length} معلم بنجاح.`);
                } else {
                    alert('لم يتم العثور على معلمين جدد للاستيراد. قد تكون البيانات مكررة أو أن الملف لا يتبع الصيغة الصحيحة.');
                }

            } catch (error) {
                console.error("Error reading or parsing Excel file:", error);
                alert('حدث خطأ أثناء قراءة الملف. يرجى التأكد من أنه ملف Excel صالح وبالصيغة المطلوبة.');
            }
        };
        reader.onerror = (error) => {
             console.error("File reading error:", error);
             alert('فشل في قراءة الملف.');
        }
        reader.readAsArrayBuffer(file);
    };

    return (
        <div className="space-y-8">
            <header>
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white">إدارة المعلمين</h2>
                <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">إضافة وتعديل بيانات المعلمين في النظام.</p>
            </header>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                 <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                    <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-200">إضافة معلم</h3>
                    <div>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileImport}
                            className="hidden"
                            accept=".xlsx, .xls"
                        />
                        <button
                            onClick={handleImportClick}
                            className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors"
                        >
                            استيراد من ملف Excel
                        </button>
                    </div>
                </div>
                 <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                    للاستيراد، يجب أن يحتوي ملف Excel على البيانات في أول عمودين: <code className="bg-gray-100 dark:bg-gray-700 p-1 rounded">العمود الأول لاسم المعلم</code>، و<code className="bg-gray-100 dark:bg-gray-700 p-1 rounded">العمود الثاني للتخصص</code>. سيتم تجاهل الصف الأول (العناوين).
                 </p>
                <form onSubmit={handleAddTeacher} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <div className="space-y-2">
                        <label htmlFor="teacherName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">اسم المعلم</label>
                        <input
                            id="teacherName"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                            placeholder="مثال: أحمد محمد"
                            required
                        />
                    </div>
                    <div className="space-y-2">
                        <label htmlFor="specialization" className="block text-sm font-medium text-gray-700 dark:text-gray-300">التخصص</label>
                        <input
                            id="specialization"
                            type="text"
                            value={specialization}
                            onChange={(e) => setSpecialization(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                            placeholder="مثال: رياضيات"
                            required
                        />
                    </div>
                    <button type="submit" className="w-full md:w-auto justify-self-start bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors">
                        إضافة معلم
                    </button>
                </form>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold mb-4 text-gray-700 dark:text-gray-200">قائمة المعلمين</h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">اسم المعلم</th>
                                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">التخصص</th>
                                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">إجراء</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {teachers.length > 0 ? teachers.map(teacher => (
                                <tr key={teacher.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{teacher.name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{teacher.specialization}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        <button onClick={() => handleDeleteTeacher(teacher.id)} className="text-red-600 hover:text-red-900 dark:text-red-500 dark:hover:text-red-400 transition-colors">
                                            <TrashIcon className="w-5 h-5" />
                                        </button>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={3} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">لا يوجد معلمون مضافون بعد.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}