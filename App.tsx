import React, { useState } from 'react';
import { SchoolContextProvider, useSchoolContext } from './context/SchoolContext';
import TeachersManager from './components/TeachersManager';
import ClassesManager from './components/ClassesManager';
import SubjectsManager from './components/SubjectsManager';
import AssignmentsManager from './components/AssignmentsManager';
import ScheduleGenerator from './components/ScheduleGenerator';
import SettingsPage from './components/SettingsPage';
import ResourcesManager from './components/ResourcesManager';
import ConstraintsManager from './components/ConstraintsManager';
import ProfilePage from './components/ProfilePage';
import { UsersIcon, BookOpenIcon, AcademicCapIcon, ClipboardListIcon, CalendarIcon, SettingsIcon, BeakerIcon, LockIcon, ProfileIcon, IconProps } from './components/Icons';
import SaveButton from './components/SaveButton';

type Page = 'profile' | 'teachers' | 'classes' | 'subjects' | 'assignments' | 'resources' | 'constraints' | 'schedule' | 'settings';

const NavItem: React.FC<{ icon: React.FC<IconProps>; label: string; isActive: boolean; onClick: () => void }> = ({ icon: Icon, label, isActive, onClick }) => (
    <button
        onClick={onClick}
        className={`flex items-center w-full px-4 py-3 text-right text-base transition-colors duration-200 ${
            isActive
                ? 'bg-blue-600 text-white'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
        }`}
    >
        <Icon className="w-6 h-6 ml-4" />
        <span>{label}</span>
    </button>
);

const AppLayout: React.FC = () => {
    const [currentPage, setCurrentPage] = useState<Page>('teachers');
    const { profile } = useSchoolContext();
    const pagesWithSaveButton: Page[] = ['teachers', 'classes', 'subjects', 'assignments', 'resources', 'constraints', 'profile'];

    const renderPage = () => {
        switch (currentPage) {
            case 'profile':
                return <ProfilePage />;
            case 'teachers':
                return <TeachersManager />;
            case 'classes':
                return <ClassesManager />;
            case 'subjects':
                return <SubjectsManager />;
            case 'assignments':
                return <AssignmentsManager />;
            case 'resources':
                return <ResourcesManager />;
            case 'constraints':
                return <ConstraintsManager />;
            case 'schedule':
                return <ScheduleGenerator />;
            case 'settings':
                return <SettingsPage />;
            default:
                return <TeachersManager />;
        }
    };

    return (
        <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
            <aside className="w-64 flex-shrink-0 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700">
                <div className="flex flex-col h-full">
                    <div className="flex flex-col items-center justify-center h-24 border-b dark:border-gray-700 px-4">
                       <h1 className="text-xl font-bold text-blue-600 dark:text-blue-400 text-center">رسام للجداول المدرسية</h1>
                       <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400">RaSSaM Table</h2>
                    </div>
                    <nav className="flex-1 mt-4">
                        <NavItem icon={UsersIcon} label="المعلمون" isActive={currentPage === 'teachers'} onClick={() => setCurrentPage('teachers')} />
                        <NavItem icon={AcademicCapIcon} label="الفصول الدراسية" isActive={currentPage === 'classes'} onClick={() => setCurrentPage('classes')} />
                        <NavItem icon={BookOpenIcon} label="المواد الدراسية" isActive={currentPage === 'subjects'} onClick={() => setCurrentPage('subjects')} />
                        <NavItem icon={BeakerIcon} label="الموارد" isActive={currentPage === 'resources'} onClick={() => setCurrentPage('resources')} />
                        <NavItem icon={ClipboardListIcon} label="إسناد المواد" isActive={currentPage === 'assignments'} onClick={() => setCurrentPage('assignments')} />
                        <NavItem icon={LockIcon} label="القيود" isActive={currentPage === 'constraints'} onClick={() => setCurrentPage('constraints')} />
                        <NavItem icon={CalendarIcon} label="توليد الجدول" isActive={currentPage === 'schedule'} onClick={() => setCurrentPage('schedule')} />
                    </nav>
                     <div className="mt-auto border-t dark:border-gray-700">
                         <NavItem icon={ProfileIcon} label="ملف المدرسة" isActive={currentPage === 'profile'} onClick={() => setCurrentPage('profile')} />
                         <NavItem icon={SettingsIcon} label="الإعدادات" isActive={currentPage === 'settings'} onClick={() => setCurrentPage('settings')} />
                    </div>
                </div>
            </aside>
            <main className="flex-1 p-6 sm:p-8 md:p-10 overflow-y-auto relative">
                {renderPage()}
                {pagesWithSaveButton.includes(currentPage) && <SaveButton />}
            </main>
        </div>
    );
};

const AppContent: React.FC = () => {
    const { profile } = useSchoolContext();

    if (!profile) {
        return <ProfilePage />;
    }

    return <AppLayout />;
}

export default function App() {
    return (
        <SchoolContextProvider>
            <AppContent />
        </SchoolContextProvider>
    );
}
