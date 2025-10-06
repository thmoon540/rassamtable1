import React, { useState, useEffect } from 'react';
import { useSchoolContext } from '../context/SchoolContext';
import { KeyIcon } from './Icons';

export default function SettingsPage() {
    const { apiKey, setApiKey, clearAllData } = useSchoolContext();
    const [keyInput, setKeyInput] = useState('');
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saved'>('idle');

    useEffect(() => {
        if (apiKey) {
            setKeyInput(apiKey);
        }
    }, [apiKey]);
    
    const handleSaveKey = () => {
        setApiKey(keyInput);
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
    };

    const handleClearAllData = () => {
        if (window.confirm("تحذير: سيتم حذف جميع البيانات المدخلة (المعلمون، الفصول، المواد، الإسنادات، ملف المدرسة، ...إلخ) بشكل نهائي. هل أنت متأكد من رغبتك في المتابعة؟")) {
            clearAllData();
            // The app will re-render to the profile page automatically
            alert("تم حذف جميع البيانات بنجاح.");
        }
    };

    return (
        <div className="space-y-8">
            <header>
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white">الإعدادات</h2>
                <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">إدارة بيانات التطبيق العامة ومفتاح API.</p>
            </header>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md max-w-2xl">
                 <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-200 mb-2">إدارة مفتاح API</h3>
                 <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                    لتوليد الجداول، تحتاج إلى مفتاح API من Google AI Studio. يمكنك الحصول عليه مجانًا من <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">هذا الرابط</a>.
                 </p>
                 <div className="flex items-start gap-4">
                    <div className="relative flex-grow">
                         <KeyIcon className="absolute top-1/2 -translate-y-1/2 right-3 w-5 h-5 text-gray-400" />
                         <input
                            type="password"
                            value={keyInput}
                            onChange={(e) => setKeyInput(e.target.value)}
                            placeholder="أدخل مفتاح API هنا"
                            className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        />
                    </div>
                    <button
                        onClick={handleSaveKey}
                        className={`px-4 py-2 rounded-md text-white font-semibold transition-colors ${saveStatus === 'saved' ? 'bg-green-600' : 'bg-blue-600 hover:bg-blue-700'}`}
                    >
                         {saveStatus === 'saved' ? 'تم الحفظ!' : 'حفظ المفتاح'}
                    </button>
                 </div>
            </div>

            <div className="bg-red-50 dark:bg-gray-800 border-r-4 border-red-500 p-6 rounded-lg shadow-md max-w-2xl">
                 <h3 className="text-xl font-semibold text-red-800 dark:text-red-300">منطقة الخطر</h3>
                 <p className="text-sm text-red-700 dark:text-red-400 mt-1">
                    الإجراء التالي لا يمكن التراجع عنه. سيؤدي إلى حذف جميع البيانات المخزنة في هذا المتصفح بشكل نهائي.
                 </p>
                 <button 
                    onClick={handleClearAllData}
                    className="mt-4 bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors"
                >
                    حذف جميع البيانات والبدء من جديد
                </button>
            </div>
        </div>
    );
}