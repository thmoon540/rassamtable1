import React, { useState } from 'react';
import { useSchoolContext } from '../context/SchoolContext';
import { SaveIcon } from './Icons';

export default function SaveButton() {
    const { saveAllData } = useSchoolContext();
    const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

    const handleSave = () => {
        setStatus('saving');
        const success = saveAllData();
        if (success) {
            setStatus('saved');
            setTimeout(() => {
                setStatus('idle');
            }, 2000); // Revert back to idle after 2 seconds
        } else {
            alert('فشل حفظ البيانات. يرجى مراجعة وحدة التحكم.');
            setStatus('idle');
        }
    };

    const getButtonContent = () => {
        switch (status) {
            case 'saving':
                return 'جاري الحفظ...';
            case 'saved':
                return 'تم الحفظ!';
            case 'idle':
            default:
                return 'حفظ التغييرات';
        }
    };

    return (
        <button
            onClick={handleSave}
            disabled={status !== 'idle'}
            // Positioned at bottom-left for RTL layout
            className={`fixed bottom-8 left-8 z-50 flex items-center justify-center px-5 py-3 rounded-full shadow-lg transition-all duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-50 dark:focus:ring-offset-gray-900
                ${status === 'saved' ? 'bg-green-600 hover:bg-green-700 focus:ring-green-500' : 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'}
                ${status !== 'idle' ? 'cursor-not-allowed' : ''}
                text-white font-semibold text-lg`}
            aria-live="polite"
        >
            <SaveIcon className="w-6 h-6 ml-2" />
            <span>{getButtonContent()}</span>
        </button>
    );
}