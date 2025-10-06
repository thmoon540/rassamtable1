import React, { useState, useRef } from 'react';
import { useSchoolContext } from '../context/SchoolContext';
import { Subject } from '../types';
import { TrashIcon } from './Icons';

// Fix: Declare XLSX as a global variable to handle its loading from a CDN.
declare var XLSX: any;

export default function SubjectsManager() {
    const { subjects, setSubjects, resources } = useSchoolContext();
    const [name, setName] = useState('');
    const [periodsPerWeek, setPeriodsPerWeek] = useState(1);
    const [selectedResourceId, setSelectedResourceId] = useState<string>('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleAddSubject = (e: React.FormEvent) => {
        e.preventDefault();
        if (name && periodsPerWeek > 0) {
            const newSubject: Subject = {
                id: crypto.randomUUID(),
                name,
                periodsPerWeek,
                resourceId: selectedResourceId || undefined,
            };
            setSubjects([...subjects, newSubject]);
            setName('');
            setPeriodsPerWeek(1);
            setSelectedResourceId('');
        }
    };

    const handleDeleteSubject = (id: string) => {
        setSubjects(subjects.filter(subject => subject.id !== id));
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        event.target.value = '';

        // @ts-ignore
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
                
                // @ts-ignore
                const rows: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, blankrows: false });

                if (rows.length < 2) {
                    alert('الملف فارغ أو لا يحتوي على بيانات.');
                    return;
                }
                
                const dataRows = rows.slice(1);
                const existingSubjectNames = new Set(subjects.map(s => s.name.trim().toLowerCase()));
                const newSubjects: Subject[] = [];

                dataRows.forEach((row, index) => {
                    const subjectName = row[1]?.toString().trim(); // Column 2 is subject name
                    const periods = parseInt(row[2], 10); // Column 3 is periods

                    if (!subjectName || isNaN(periods) || periods <= 0) {
                        console.warn(`Skipping invalid row ${index + 2}:`, row);
                        return;
                    }

                    if (existingSubjectNames.has(subjectName.toLowerCase())) {
                        return;
                    }

                    newSubjects.push({
                        id: crypto.randomUUID(),
                        name: subjectName,
                        periodsPerWeek: periods
                    });
                    existingSubjectNames.add(subjectName.toLowerCase());
                });

                if (newSubjects.length > 0) {
                    setSubjects(prev => [...prev, ...newSubjects]);
                    alert(`تم استيراد ${newSubjects.length} مادة دراسية بنجاح.`);
                } else {
                    alert('لم يتم العثور على مواد جديدة للاستيراد.');
                }

            } catch (error) {
                console.error("Error reading or parsing Excel file:", error);
                alert('حدث خطأ أثناء قراءة الملف.');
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
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white">إدارة المواد الدراسية</h2>
                <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">إضافة المواد وتحديد عدد الحصص الأسبوعية وربطها بالموارد المتاحة.</p>
            </header>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                 <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                    <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-200">إضافة مادة جديدة</h3>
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
                    للاستيراد، يجب أن يحتوي ملف Excel على ثلاثة أعمدة: <code className="bg-gray-100 dark:bg-gray-700 p-1 rounded">الفصول</code>، <code className="bg-gray-100 dark:bg-gray-700 p-1 rounded">اسم المادة</code>، و <code className="bg-gray-100 dark:bg-gray-700 p-1 rounded">عدد الحصص</code>. سيتم إنشاء المواد بناءً على العمودين الثاني والثالث.
                 </p>
                <form onSubmit={handleAddSubject} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <div className="space-y-2">
                        <label htmlFor="subjectName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">اسم المادة</label>
                        <input
                            id="subjectName"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                            placeholder="مثال: الرياضيات"
                            required
                        />
                    </div>
                    <div className="space-y-2">
                        <label htmlFor="periodsPerWeek" className="block text-sm font-medium text-gray-700 dark:text-gray-300">الحصص أسبوعيًا</label>
                        <input
                            id="periodsPerWeek"
                            type="number"
                            value={periodsPerWeek}
                            onChange={(e) => setPeriodsPerWeek(parseInt(e.target.value, 10))}
                            min="1"
                            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                            required
                        />
                    </div>
                    <div className="space-y-2">
                         <label htmlFor="resource" className="block text-sm font-medium text-gray-700 dark:text-gray-300">المورد المطلوب (اختياري)</label>
                        <select
                            id="resource"
                            value={selectedResourceId}
                            onChange={(e) => setSelectedResourceId(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        >
                            <option value="">-- لا يتطلب مورد --</option>
                            {resources.map(r => (
                                <option key={r.id} value={r.id}>{r.name}</option>
                            ))}
                        </select>
                    </div>
                    <button type="submit" className="w-full md:w-auto justify-self-start bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors">
                        إضافة مادة
                    </button>
                </form>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold mb-4 text-gray-700 dark:text-gray-200">قائمة المواد</h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">اسم المادة</th>
                                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">الحصص/الأسبوع</th>
                                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">المورد المطلوب</th>
                                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">إجراء</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {subjects.length > 0 ? subjects.map(subject => {
                                const resource = resources.find(r => r.id === subject.resourceId);
                                return (
                                <tr key={subject.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{subject.name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{subject.periodsPerWeek}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{resource?.name || '---'}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        <button onClick={() => handleDeleteSubject(subject.id)} className="text-red-600 hover:text-red-900 dark:text-red-500 dark:hover:text-red-400 transition-colors">
                                            <TrashIcon className="w-5 h-5" />
                                        </button>
                                    </td>
                                </tr>
                                )}
                            ) : (
                                <tr>
                                    <td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">لا توجد مواد مضافة بعد.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}