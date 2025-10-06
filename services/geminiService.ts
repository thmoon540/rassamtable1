import { GoogleGenAI, Type } from "@google/genai";
import { Teacher, Class, Subject, Assignment, Resource, TeacherConstraint } from '../types';

interface ScheduleData {
    teachers: Teacher[];
    classes: Class[];
    subjects: Subject[];
    assignments: Assignment[];
    resources: Resource[];
    teacherConstraints: TeacherConstraint[];
}

export async function generateSchedulePrompt(data: ScheduleData, apiKey: string): Promise<string> {
    if (!apiKey) {
        throw new Error("API key not provided.");
    }

    const ai = new GoogleGenAI({ apiKey });

    const formattedAssignments = data.assignments.map(a => {
        const teacher = data.teachers.find(t => t.id === a.teacherId);
        const subject = data.subjects.find(s => s.id === a.subjectId);
        const classItem = data.classes.find(c => c.id === a.classId);
        return {
            teacher: teacher?.name,
            subject: subject?.name,
            class: classItem?.name,
            periods: subject?.periodsPerWeek
        };
    });

    const formattedSubjectsWithResources = data.subjects.map(s => {
        const resource = data.resources.find(r => r.id === s.resourceId);
        return {
            subject: s.name,
            requiredResource: resource?.name || null
        };
    }).filter(s => s.requiredResource);

    const formattedTeacherConstraints = data.teacherConstraints.map(c => {
        const teacher = data.teachers.find(t => t.id === c.teacherId);
        return `المعلم "${teacher?.name}" غير متاح يوم ${c.day} في الحصة ${c.period}.`;
    });

    const prompt = `
        أنت خبير عالمي في إنشاء الجداول المدرسية. مهمتك هي إنشاء جدول أسبوعي للمدرسة بناءً على البيانات والقيود الصارمة التالية.
        الأسبوع الدراسي من الأحد إلى الخميس، ويتكون من 7 حصص يوميًا.

        **البيانات الأساسية:**
        *   **الفصول:** ${JSON.stringify(data.classes.map(c => c.name))}
        *   **المعلمون:** ${JSON.stringify(data.teachers.map(t => t.name))}
        *   **الموارد المتاحة (المحدودة):** ${JSON.stringify(data.resources.map(r => r.name))}
        *   **إسنادات المواد (المعلم، المادة، الفصل، عدد الحصص الأسبوعية):** ${JSON.stringify(formattedAssignments)}
        *   **المواد التي تتطلب موارد خاصة:** ${JSON.stringify(formattedSubjectsWithResources)}
        
        **القيود الصارمة (يجب الالتزام بها بالكامل):**
        1.  **عدم تعارض المعلمين:** لا يمكن لمعلم أن يكون في فصلين مختلفين في نفس الوقت.
        2.  **عدم تعارض الفصول:** لا يمكن لفصل أن يكون لديه حصتان في نفس الوقت.
        3.  **إكمال النصاب:** يجب تدريس كل مادة لعدد الحصص الأسبوعية المحددة لها في كل فصل تم إسنادها إليه.
        4.  **توزيع المواد:** قم بتوزيع المواد على مدار الأسبوع بشكل متساوٍ قدر الإمكان لكل فصل. يمنع منعاً باتاً تكرار نفس المادة لنفس الفصل في نفس اليوم.
        5.  **قيود الموارد:** إذا كانت مادة تتطلب موردًا (مثل "مختبر العلوم")، فلا يمكن جدولة مادتين مختلفتين تتطلبان نفس المورد في نفس الوقت تمامًا (نفس اليوم ونفس الحصة).
        6.  **قيود عدم تفرغ المعلمين:** يجب الالتزام بقائمة الأوقات غير المتاحة للمعلمين التالية:
            ${formattedTeacherConstraints.length > 0 ? formattedTeacherConstraints.join('\n') : "لا توجد قيود عدم تفرغ محددة."}
        7.  **صيغة المخرجات:** يجب أن يكون الناتج بصيغة JSON فقط، بدون أي نصوص إضافية أو علامات markdown.

        **صيغة المخرجات المطلوبة (JSON):**
        يرجى تقديم المخرجات ككائن JSON واحد فقط. يجب أن يحتوي الكائن الجذري على مفاتيح لأسماء الفصول.
        قيمة كل فصل يجب أن تكون كائنًا يحتوي على مفاتيح لكل يوم من أيام الأسبوع (الأحد, الاثنين, الثلاثاء, الأربعاء, الخميس).
        كل يوم يجب أن يكون مصفوفة من 7 عناصر، حيث كل عنصر هو سلسلة نصية بصيغة "اسم المادة (اسم المعلم)".
        إذا كانت الحصة شاغرة، استخدم السلسلة "---".
        تأكد من أن أسماء الأيام باللغة العربية.
    `;
    
    const dayScheduleSchema = {
        type: Type.ARRAY,
        description: "An array of 7 strings, representing the schedule for one day.",
        items: {
            type: Type.STRING,
            description: 'The subject and teacher for a period, e.g., "الرياضيات (أحمد محمد)" or "---" for an empty slot.'
        }
    };

    const classScheduleSchema = {
        type: Type.OBJECT,
        description: "The weekly schedule for a single class.",
        properties: {
            "الأحد": dayScheduleSchema,
            "الاثنين": dayScheduleSchema,
            "الثلاثاء": dayScheduleSchema,
            "الأربعاء": dayScheduleSchema,
            "الخميس": dayScheduleSchema,
        },
        required: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"]
    };

    const scheduleProperties: { [key: string]: typeof classScheduleSchema } = {};
    const classNames = data.classes.map(c => c.name);
    for (const className of classNames) {
        scheduleProperties[className] = classScheduleSchema;
    }

    const responseSchema = {
        type: Type.OBJECT,
        properties: scheduleProperties,
        required: classNames,
        description: "An object where each key is a class name, and the value is the schedule for that class."
    };
    
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: responseSchema,
                temperature: 0.2 // Lower temperature for more deterministic and rule-following output
            }
        });

        return response.text;
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        if (error instanceof Error && (error.message.includes('API key not valid') || error.message.includes('invalid'))) {
             throw new Error("مفتاح API المقدم غير صالح أو منتهي الصلاحية. يرجى التحقق منه في صفحة الإعدادات.");
        }
        throw new Error("فشل توليد الجدول من نموذج الذكاء الاصطناعي. قد تكون البيانات أو القيود المدخلة معقدة جدًا أو متعارضة.");
    }
}