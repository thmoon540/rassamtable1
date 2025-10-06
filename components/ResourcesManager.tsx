import React, { useState } from 'react';
import { useSchoolContext } from '../context/SchoolContext';
import { Resource } from '../types';
import { TrashIcon } from './Icons';

export default function ResourcesManager() {
    const { resources, setResources } = useSchoolContext();
    const [name, setName] = useState('');

    const handleAddResource = (e: React.FormEvent) => {
        e.preventDefault();
        if (name && !resources.some(r => r.name.toLowerCase() === name.trim().toLowerCase())) {
            const newResource: Resource = {
                id: crypto.randomUUID(),
                name: name.trim(),
            };
            setResources([...resources, newResource]);
            setName('');
        } else if (name) {
            alert("هذا المورد موجود بالفعل.");
        }
    };

    const handleDeleteResource = (id: string) => {
        // TODO: Add a check if this resource is used by any subject before deleting
        setResources(resources.filter(r => r.id !== id));
    };

    return (
        <div className="space-y-8">
            <header>
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white">إدارة الموارد</h2>
                <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">إضافة وتعديل الموارد المحدودة في المدرسة (مثل المختبرات، الصالات الرياضية).</p>
            </header>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold mb-4 text-gray-700 dark:text-gray-200">إضافة مورد جديد</h3>
                <form onSubmit={handleAddResource} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <div className="space-y-2 md:col-span-2">
                        <label htmlFor="resourceName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">اسم المورد</label>
                        <input
                            id="resourceName"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                            placeholder="مثال: مختبر العلوم"
                            required
                        />
                    </div>
                    <button type="submit" className="w-full md:w-auto justify-self-start bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors">
                        إضافة مورد
                    </button>
                </form>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold mb-4 text-gray-700 dark:text-gray-200">قائمة الموارد</h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">اسم المورد</th>
                                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">إجراء</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {resources.length > 0 ? resources.map(r => (
                                <tr key={r.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{r.name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        <button onClick={() => handleDeleteResource(r.id)} className="text-red-600 hover:text-red-900 dark:text-red-500 dark:hover:text-red-400 transition-colors">
                                            <TrashIcon className="w-5 h-5" />
                                        </button>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={2} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">لا توجد موارد مضافة بعد.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
