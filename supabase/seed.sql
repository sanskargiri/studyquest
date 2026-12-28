-- StudyQuest Sample Bilingual Seed Data
-- Run after 001_initial_schema.sql and 002_rls_policies.sql

INSERT INTO public.courses (id, name_en, name_ne, slug, description_en, description_ne, image_url, is_published)
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    'Computer Science & IT',
    'कम्प्युटर विज्ञान र सूचना प्रविधि',
    'computer-science-it',
    'Core computer science, programming fundamentals, networking, and database concepts.',
    'आधारभूत कम्प्युटर विज्ञान, प्रोग्रामिङ, नेटवर्किङ र डाटाबेसका मुख्य अवधारणाहरू।',
    NULL,
    TRUE
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'General Science',
    'सामान्य विज्ञान',
    'general-science',
    'Practice physics, chemistry, and biology concepts for school and competitive exams.',
    'विद्यालय र प्रतिस्पर्धात्मक परीक्षाका लागि भौतिक विज्ञान, रसायन विज्ञान र जीवविज्ञान अभ्यास गर्नुहोस्।',
    NULL,
    TRUE
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.subjects (id, course_id, name_en, name_ne, slug, description_en, description_ne, is_published)
VALUES
  (
    'aaaa1111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111',
    'Computer Fundamentals',
    'कम्प्युटर आधारभूत',
    'computer-fundamentals',
    'Hardware, software, operating systems, and binary number systems.',
    'हार्डवेयर, सफ्टवेयर, अपरेटिङ सिस्टम र बाइनरी संख्या प्रणाली।',
    TRUE
  ),
  (
    'bbbb2222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-222222222222',
    'Physics Basics',
    'भौतिक विज्ञान आधारभूत',
    'physics-basics',
    'Motion, force, energy, light, and electricity fundamentals.',
    'गति, बल, ऊर्जा, प्रकाश र विद्युतका आधारभूत सिद्धान्तहरू।',
    TRUE
  )
ON CONFLICT (course_id, slug) DO NOTHING;

INSERT INTO public.questions (
  id, subject_id, question_type, question_en, question_ne,
  options, correct_answer, accepted_answers, explanation_en, explanation_ne, is_published
)
VALUES
  (
    'c1111111-1111-4111-8111-111111111111',
    'aaaa1111-1111-4111-8111-111111111111',
    'mcq',
    'Which part of the computer is known as the brain of the computer?',
    'कम्प्युटरको कुन भागलाई कम्प्युटरको मस्तिष्क भनिन्छ?',
    '{"en": ["RAM", "CPU", "Hard Disk", "Monitor"], "ne": ["र्‍याम (RAM)", "सीपीयू (CPU)", "हार्ड डिस्क", "मोनिटर"]}'::jsonb,
    '{"index": 1}'::jsonb,
    NULL,
    'The Central Processing Unit (CPU) executes instructions and coordinates computer operations.',
    'सेन्ट्रल प्रोसेसिङ युनिट (CPU) ले निर्देशनहरू कार्यान्वयन गर्छ र कम्प्युटरका कार्यहरू समन्वय गर्छ।',
    TRUE
  ),
  (
    'c2222222-2222-4222-8222-222222222222',
    'aaaa1111-1111-4111-8111-111111111111',
    'true_false',
    'RAM is volatile memory, meaning its contents are lost when power is turned off.',
    'र्‍याम (RAM) अस्थायी (volatile) मेमोरी हो, अर्थात् बिजुली बन्द हुँदा यसमा भएको डाटा मेटिन्छ।',
    NULL,
    '{"value": true}'::jsonb,
    NULL,
    'RAM requires continuous electrical power to retain stored data.',
    'र्‍याममा डाटा सुरक्षित राख्न निरन्तर विद्युत आपूर्ति आवश्यक पर्दछ।',
    TRUE
  ),
  (
    'c3333333-3333-4333-8333-333333333333',
    'aaaa1111-1111-4111-8111-111111111111',
    'fill_blank',
    'What does HTTP stand for?',
    'HTTP को पूरा रूप के हो?',
    NULL,
    '{"en": "HyperText Transfer Protocol", "ne": "हाइपरटेक्स्ट ट्रान्सफर प्रोटोकल"}'::jsonb,
    '{"en": ["HyperText Transfer Protocol", "Hypertext Transfer Protocol"], "ne": ["हाइपरटेक्स्ट ट्रान्सफर प्रोटोकल"]}'::jsonb,
    'HTTP stands for HyperText Transfer Protocol, the foundation of data communication on the Web.',
    'HTTP को पूरा रूप हाइपरटेक्स्ट ट्रान्सफर प्रोटोकल हो, जुन वेबमा डाटा आदानप्रदानको आधार हो।',
    TRUE
  ),
  (
    'c4444444-4444-4444-8444-444444444444',
    'bbbb2222-2222-4222-8222-222222222222',
    'mcq',
    'What is the SI unit of force?',
    'बल (Force) को SI एकाइ के हो?',
    '{"en": ["Joule", "Watt", "Newton", "Pascal"], "ne": ["जुल", "वाट", "न्युटन", "पास्कल"]}'::jsonb,
    '{"index": 2}'::jsonb,
    NULL,
    'Force is measured in Newtons (N), named after Sir Isaac Newton.',
    'बललाई सर आइज्याक न्युटनको सम्मानमा न्युटन (N) एकाइमा नापिन्छ।',
    TRUE
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.quizzes (
  id, subject_id, title_en, title_ne, slug,
  description_en, description_ne, instructions_en, instructions_ne,
  difficulty, timer_enabled, time_limit_minutes, marks_per_question, is_published
)
VALUES
  (
    'f1111111-1111-4111-8111-111111111111',
    'aaaa1111-1111-4111-8111-111111111111',
    'Computer Basics Practice Quiz',
    'कम्प्युटर आधारभूत अभ्यास क्विज',
    'computer-basics-practice-quiz',
    'Test your foundational knowledge of computer hardware, memory, and web protocols.',
    'कम्प्युटर हार्डवेयर, मेमोरी र वेब प्रोटोकल सम्बन्धी आफ्नो आधारभूत ज्ञान परीक्षण गर्नुहोस्।',
    'Read each question carefully. You can navigate between questions before submitting.',
    'प्रत्येक प्रश्न ध्यानपूर्वक पढ्नुहोस्। बुझाउनुअघि प्रश्नहरू बीच अगाडि पछाडि जान सक्नुहुन्छ।',
    'easy',
    TRUE,
    5,
    1,
    TRUE
  ),
  (
    'f2222222-2222-4222-8222-222222222222',
    'bbbb2222-2222-4222-8222-222222222222',
    'Physics Units & Motion Quiz',
    'भौतिक विज्ञान एकाइ र गति क्विज',
    'physics-units-motion-quiz',
    'Quick practice quiz on fundamental SI units and physics concepts.',
    'आधारभूत SI एकाइ र भौतिक विज्ञानका अवधारणाहरूमा छिटो अभ्यास क्विज।',
    'Select the best answer for each question. There is no negative marking.',
    'प्रत्येक प्रश्नको लागि सही उत्तर छान्नुहोस्। गलत उत्तरमा अंक काटिने छैन।',
    'easy',
    FALSE,
    NULL,
    1,
    TRUE
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.quiz_questions (quiz_id, question_id, display_order, marks)
VALUES
  ('f1111111-1111-4111-8111-111111111111', 'c1111111-1111-4111-8111-111111111111', 1, 1),
  ('f1111111-1111-4111-8111-111111111111', 'c2222222-2222-4222-8222-222222222222', 2, 1),
  ('f1111111-1111-4111-8111-111111111111', 'c3333333-3333-4333-8333-333333333333', 3, 1),
  ('f2222222-2222-4222-8222-222222222222', 'c4444444-4444-4444-8444-444444444444', 1, 1)
ON CONFLICT (quiz_id, question_id) DO NOTHING;
