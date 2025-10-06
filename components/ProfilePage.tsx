import React, { useState, useEffect } from 'react';
import { useSchoolContext } from '../context/SchoolContext';
import { SchoolProfile } from '../types';

export default function ProfilePage() {
    const { profile, setProfile } = useSchoolContext();
    const [formData, setFormData] = useState<SchoolProfile>({
        educationDepartment: '',
        schoolName: '',
        schoolGender: 'بنين',
        principalName: '',
        ministryId: '',
        contactNumber: '',
        email: ''
    });

    useEffect(() => {
        if (profile) {
            setFormData(profile);
        }
    }, [profile]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setProfile(formData);
        alert('تم حفظ بيانات المدرسة بنجاح!');
    };
    
    // Fix: Replaced custom style class with standard Tailwind CSS classes.
    const inputStyle = "w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white";

    return (
        <div className="flex flex-col items-center justify-center min-h-full bg-gray-50 dark:bg-gray-900 p-4">
            <div className="w-full max-w-4xl mx-auto">
                 <header className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-blue-600 dark:text-blue-400">رسام للجداول المدرسية</h1>
                    <h2 className="text-lg font-medium text-gray-500 dark:text-gray-400">RaSSaM Table</h2>
                    <p className="mt-4 text-xl text-gray-700 dark:text-gray-300">
                        {profile ? 'ملف المدرسة' : 'مرحبًا بك! يرجى إكمال بيانات المدرسة للبدء.'}
                    </p>
                </header>
                
                <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                            
                            {/* School Info */}
                            <div className="space-y-2">
                                <label htmlFor="schoolName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">اسم المدرسة</label>
                                <input type="text" name="schoolName" id="schoolName" value={formData.schoolName} onChange={handleChange} required className={inputStyle} />
                            </div>
                             <div className="space-y-2">
                                <label htmlFor="educationDepartment" className="block text-sm font-medium text-gray-700 dark:text-gray-300">إدارة التعليم</label>
                                <input type="text" name="educationDepartment" id="educationDepartment" value={formData.educationDepartment} onChange={handleChange} required className={inputStyle} />
                            </div>
                            <div className="space-y-2">
                                <label htmlFor="schoolGender" className="block text-sm font-medium text-gray-700 dark:text-gray-300">الجنس</label>
                                <select name="schoolGender" id="schoolGender" value={formData.schoolGender} onChange={handleChange} required className={inputStyle}>
                                    <option>بنين</option>
                                    <option>بنات</option>
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label htmlFor="ministryId" className="block text-sm font-medium text-gray-700 dark:text-gray-300">الرقم الوزاري للمدرسة</label>
                                <input type="text" name="ministryId" id="ministryId" value={formData.ministryId} onChange={handleChange} className={inputStyle} />
                            </div>

                             {/* Principal Info */}
                             <div className="space-y-2">
                                <label htmlFor="principalName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">اسم مدير/ة المدرسة</label>
                                <input type="text" name="principalName" id="principalName" value={formData.principalName} onChange={handleChange} required className={inputStyle} />
                            </div>
                            <div className="space-y-2">
                                <label htmlFor="contactNumber" className="block text-sm font-medium text-gray-700 dark:text-gray-300">رقم التواصل</label>
                                <input type="tel" name="contactNumber" id="contactNumber" value={formData.contactNumber} onChange={handleChange} className={inputStyle} />
                            </div>
                            <div className="space-y-2 md:col-span-2">
                                <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">البريد الإلكتروني</label>
                                <input type="email" name="email" id="email" value={formData.email} onChange={handleChange} className={inputStyle} />
                            </div>
                        </div>

                        <div className="pt-4 flex justify-end">
                            <button type="submit" className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors text-lg font-semibold">
                                {profile ? 'حفظ التغييرات' : 'حفظ والبدء'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
            {/* Fix: Removed non-standard <style jsx> tag. */}
        </div>
    );
}