"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";

interface ReviewModalProps {
  subjectId: string;
  subjectName: string;
  onClose: () => void;
  user: any;
  onSelectInstructor?: (instructorName: string) => void;
  onReviewAdded?: () => void;
}

export default function ReviewModal({
  subjectId,
  subjectName,
  onClose,
  user,
  onSelectInstructor,
}: ReviewModalProps) {
  const supabase = createClient();
  const [reviews, setReviews] = useState<any[]>([]);
  const [instructors, setInstructors] = useState<any[]>([]);

  // Form States สำหรับรีวิว
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);

  // States สำหรับระบบ Q&A
  const [activeReviewId, setActiveReviewId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [questionText, setQuestionText] = useState("");
  const [answerTexts, setAnswerTexts] = useState<{ [key: string]: string }>({});

  const [isAddingInstructor, setIsAddingInstructor] = useState(false); 
  const [newInstructorName, setNewInstructorName] = useState(""); 
  const [instructorsList, setInstructorsList] = useState<any[]>([]); 
  const [selectedInstructorId, setSelectedInstructorId] = useState("");

  // 1. ฟังก์ชันดึงข้อมูลรีวิวและรายชื่ออาจารย์ (แก้ไขให้ครอบคลุม)
  const fetchData = async () => {
    // ดึงข้อมูลรีวิว
    const { data: reviewData } = await supabase
      .from("reviews")
      .select("*, profiles(username), instructors(name)")
      .eq("subject_id", subjectId)
      .order("created_at", { ascending: false });

    if (reviewData) setReviews(reviewData);

    // ดึงข้อมูลรายชื่ออาจารย์สำหรับ Dropdown
    const { data: instructorData } = await supabase
      .from("instructors")
      .select("*")
      .order("name", { ascending: true });
      
    if (instructorData) {
      setInstructorsList(instructorData);
    }
  };

  // สั่งให้โหลดข้อมูลทั้งหมดทันทีเมื่อเปิดหน้าต่างป๊อปอัพขึ้นมา
  useEffect(() => {
    fetchData();
  }, [subjectId]);

  // 2. ฟังก์ชันดึงข้อมูลคำถามและคำตอบใต้รีวิวที่เลือก
  const fetchQuestionsAndAnswers = async (reviewId: string) => {
    const { data: qData } = await supabase
      .from("questions")
      .select(
        "*, profiles:asker_id(username), answers(*, profiles:user_id(username))",
      )
      .eq("review_id", reviewId)
      .order("created_at", { ascending: true });

    if (qData) setQuestions(qData);
  };

  // 3. ฟังก์ชันกดเปิด/ปิดแถบ Q&A ใต้โพสต์รีวิว
  const toggleQA = (reviewId: string) => {
    if (activeReviewId === reviewId) {
      setActiveReviewId(null);
      setQuestions([]);
    } else {
      setActiveReviewId(reviewId);
      fetchQuestionsAndAnswers(reviewId);
    }
  };

  // 4. ฟังก์ชันส่งข้อมูลรีวิว (แก้ไขบั๊กตัวแปรและการ Refetch เรียบร้อย)
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedInstructorId || selectedInstructorId === "") {
      alert("❌ ระบบไม่พบรหัสอาจารย์ กรุณาเลือกอาจารย์ใหม่อีกครั้ง");
      return;
    }

    setLoading(true); // เปิด Loading เผื่อป้องกันการกดเบิ้ล

    const { data, error } = await supabase.from("reviews").insert([
      {
        subject_id: subjectId,
        rating: rating,
        content: content, 
        instructor_id: selectedInstructorId,
        user_id: user.id,
      }
    ]);

    setLoading(false);

    if (error) {
      alert("เกิดข้อผิดพลาด: " + error.message);
    } else {
      alert("🎉 บันทึกรีวิวเรียบร้อยแล้ว!");
      setContent(""); // 🌟 ล้างช่องกรอกข้อความจริงในโค้ดของคุณสำเร็จ
      fetchData(); // 🌟 สั่งอัปเดตหน้าจอทันทีโดยใช้ชื่อฟังก์ชันที่แท้จริงของคุณ!
    }
  };

  // 5. ฟังก์ชันส่งคำถาม Q&A
  const handlePostQuestion = async (reviewId: string) => {
    if (!questionText.trim()) return;

    const questionData = {
      review_id: reviewId,
      asker_id: user ? user.id : null,
      question_text: questionText,
    };

    const { error } = await supabase.from("questions").insert([questionData]);

    if (error) {
      alert(`ไม่สามารถส่งคำถามได้: ${error.message}`);
    } else {
      setQuestionText("");
      fetchQuestionsAndAnswers(reviewId);
    }
  };

  // 6. ฟังก์ชันส่งคำตอบ
  const handlePostAnswer = async (questionId: string, reviewId: string) => {
    const text = answerTexts[questionId];
    if (!text || !text.trim() || !user) return;

    const { error } = await supabase
      .from("answers")
      .insert([
        { question_id: questionId, user_id: user.id, answer_text: text },
      ]);

    if (error) {
      alert(error.message);
    } else {
      setAnswerTexts({ ...answerTexts, [questionId]: "" });
      fetchQuestionsAndAnswers(reviewId);
    }
  };

  // 7. ฟังก์ชันลบรีวิว
  const handleDeleteReview = async (reviewId: string) => {
    if (confirm("คุณแน่ใจใช่ไหมว่าจะลบรีวิวนี้ออกถาวร?")) {
      const { error } = await supabase
        .from("reviews")
        .delete()
        .eq("id", reviewId);

      if (error) {
        alert("เกิดข้อผิดพลาดในการลบ: " + error.message);
      } else {
        alert("ลบรีวิวเรียบร้อยแล้ว!");
        fetchData(); // โหลดข้อมูลรีวิวใหม่ทันทีหลังจากลบ
      }
    }
  };

  // 8. ฟังก์ชันเพิ่มรายชื่ออาจารย์คนใหม่
  const handleAddNewInstructor = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!newInstructorName.trim()) return alert("กรุณากรอกชื่ออาจารย์");

    const { data, error } = await supabase
      .from("instructors")
      .insert([{ name: newInstructorName.trim() }])
      .select()
      .single();

    if (error) {
      alert("ไม่สามารถเพิ่มชื่ออาจารย์ได้: " + error.message);
    } else {
      alert(`เพิ่มชื่ออาจารย์ "${newInstructorName}" เรียบร้อย!`);
      setInstructorsList((prev) => [...prev, data]);
      setSelectedInstructorId(data.id); // เลือกอาจารย์ที่เพิ่งแอดให้เลยอัตโนมัติ
      setNewInstructorName("");
      setIsAddingInstructor(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header ของ Modal */}
        <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-blue-50">
          <div>
            <span className="text-xs font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
              วิชา {subjectId}
            </span>
            <h3 className="text-xl font-bold text-gray-900 mt-1">
              {subjectName}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl font-semibold p-2"
          >
            ✕
          </button>
        </div>

        {/* ส่วนเนื้อหาภายในที่สกรอลได้ */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* ฟอร์มเขียนรีวิว */}
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
            <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
              ✍️ เขียนรีวิววิชานี้
            </h4>
            {user ? (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      ให้คะแนนวิชา (1-5)
                    </label>
                    <select
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="w-full text-sm p-2 border border-gray-300 rounded-lg bg-white"
                    >
                      <option value="5">⭐⭐⭐⭐⭐ (ดีมาก)</option>
                      <option value="4">⭐⭐⭐⭐ (ดี)</option>
                      <option value="3">⭐⭐⭐ (ปานกลาง)</option>
                      <option value="2">⭐⭐ (ค่อนข้างยาก)</option>
                      <option value="1">⭐ (ไม่แนะนำ)</option>
                    </select>
                  </div>
                  <div className="mb-4">
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-sm font-semibold text-gray-700">
                        อาจารย์ผู้สอน
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsAddingInstructor(!isAddingInstructor)}
                        className="text-xs font-bold text-blue-600 hover:text-blue-700"
                      >
                        {isAddingInstructor ? "✕ ยกเลิก" : "➕ เพิ่มอาจารย์ใหม่"}
                      </button>
                    </div>

                    {isAddingInstructor ? (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="ระบุชื่อ-นามสกุล อาจารย์"
                          value={newInstructorName}
                          onChange={(e) => setNewInstructorName(e.target.value)}
                          className="flex-1 p-2 text-sm border border-gray-300 rounded-xl focus:outline-blue-500 bg-white"
                        />
                        <button
                          type="button"
                          onClick={handleAddNewInstructor}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors"
                        >
                          บันทึกชื่อ
                        </button>
                      </div>
                    ) : (
                      <select
                        value={selectedInstructorId}
                        onChange={(e) => setSelectedInstructorId(e.target.value)}
                        className="w-full p-2 text-sm border border-gray-300 rounded-xl focus:outline-blue-500 bg-white"
                        required
                      >
                        <option value="">-- เลือกอาจารย์ผู้สอน --</option>
                        {instructorsList.map((inst) => (
                          <option key={inst.id} value={inst.id}>
                            {inst.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
                <textarea
                  rows={2}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full text-sm p-2 border border-gray-300 rounded-lg bg-white"
                  placeholder="พิมพ์รีวิวของคุณที่นี่..."
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold shadow disabled:opacity-50 hover:bg-blue-700 transition-colors"
                >
                  {loading ? "กำลังบันทึก..." : "ส่งข้อมูลรีวิว"}
                </button>
              </form>
            ) : (
              <p className="text-sm text-center py-2 text-gray-500">
                🔒 กรุณา{" "}
                <a href="/login" className="text-blue-600 underline font-semibold">
                  เข้าสู่ระบบ
                </a>{" "}
                ก่อนเพื่อร่วมรีวิววิชาเรียน
              </p>
            )}
          </div>

          {/* รายการโพสต์รีวิว */}
          <div>
            <h4 className="font-bold text-gray-900 mb-3 text-lg border-b pb-2">
              💬 รีวิวทั้งหมด ({reviews.length})
            </h4>
            <div className="space-y-4">
              {reviews.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-6">ยังไม่มีรีวิวสำหรับวิชานี้ มาร่วมแชร์ประสบการณ์เป็นคนแรกกัน!</p>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="border border-gray-100 rounded-xl p-4 shadow-sm bg-white"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-bold text-gray-800">
                        👤 {rev.profiles?.username || "นิสิต CPE"}
                      </span>
                      <span className="text-xs text-amber-500 font-bold bg-amber-50 px-2 py-0.5 rounded-full">
                        {"⭐".repeat(rev.rating)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 whitespace-pre-line mb-3">
                      {rev.content}
                    </p>

                    <div className="flex items-center justify-between border-t border-gray-50 pt-3">
                      <button
                        onClick={() => {
                          if (onSelectInstructor) {
                            onSelectInstructor?.(rev.instructors?.name);
                            onClose();
                          }
                        }}
                        className="inline-flex items-center text-xs font-semibold bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 px-2.5 py-1 rounded-md transition-colors border border-transparent hover:border-blue-200"
                      >
                        👨‍🏫ผู้สอน: {rev.instructors?.name || "ไม่ระบุชื่อ"}
                      </button>

                      <button
                        onClick={() => toggleQA(rev.id)}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg transition-colors"
                      >
                        {activeReviewId === rev.id
                          ? "🔼 ปิดช่องถามตอบ"
                          : "❓ ถาม-ตอบ ใต้รีวิวนี้"}
                      </button>
                      
                      {user &&
                        (user.id === rev.user_id ||
                          user.email === "dusita.jo@ku.th") && (
                          <button
                            onClick={() => handleDeleteReview(rev.id)}
                            className="text-xs font-semibold text-red-500 hover:text-red-700 p-1 rounded-md hover:bg-red-50 transition-colors"
                          >
                            🗑️ ลบรีวิว
                          </button>
                        )}
                    </div>

                    {/* บอร์ดถามตอบเพิ่มเติม (Q&A) */}
                    {activeReviewId === rev.id && (
                      <div className="mt-4 pt-4 border-t-2 border-dashed border-gray-100 bg-slate-50/50 p-3 rounded-xl space-y-3">
                        <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                          🎯 กระดานถามตอบเพิ่มเติม
                        </h5>

                        <div className="space-y-3">
                          {questions.map((q) => (
                            <div
                              key={q.id}
                              className="bg-white p-3 rounded-lg border border-gray-200 shadow-2xs"
                            >
                              <p className="text-sm text-gray-800 font-medium">
                                ❓{" "}
                                <span className="text-xs text-gray-400">
                                  ({q.profiles?.username || "บุคคลทั่วไป"}):
                                </span>{" "}
                                {q.question_text}
                              </p>

                              <div className="mt-2 ml-4 pl-3 border-l-2 border-blue-500 space-y-1.5">
                                {q.answers?.map((ans: any) => (
                                  <p
                                    key={ans.id}
                                    className="text-xs text-gray-600 bg-blue-50/50 p-1.5 rounded"
                                  >
                                    💡{" "}
                                    <strong className="text-blue-900">
                                      {ans.profiles?.username || "ผู้ตอบ"}:
                                    </strong>{" "}
                                    {ans.answer_text}
                                  </p>
                                ))}
                              </div>

                              {user ? (
                                <div className="mt-2 flex gap-2 ml-4">
                                  <input
                                    type="text"
                                    placeholder="พิมพ์ตอบคำถามนี้..."
                                    value={answerTexts[q.id] || ""}
                                    onChange={(e) =>
                                      setAnswerTexts({
                                        ...answerTexts,
                                        [q.id]: e.target.value,
                                      })
                                    }
                                    className="text-xs p-1.5 flex-1 border border-gray-200 rounded focus:outline-blue-500 bg-gray-50"
                                  />
                                  <button
                                    onClick={() => handlePostAnswer(q.id, rev.id)}
                                    className="text-xs bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 font-medium"
                                  >
                                    ตอบ
                                  </button>
                                </div>
                              ) : (
                                <p className="text-[10px] text-gray-400 mt-1 ml-4">
                                  🔒 กรุณาล็อกอินเพื่อตอบคำถามข้อนี้
                                </p>
                              )}
                            </div>
                          ))}
                        </div>

                        <div className="flex gap-2 pt-2 border-t border-gray-200/50 mt-3">
                          <input
                            type="text"
                            placeholder={
                              user
                                ? "มีคำถามสงสัยเพิ่มเติมไหม? ถามตรงนี้ได้เลย..."
                                : "💬 ถามคำถามในฐานะบุคคลทั่วไป..."
                            }
                            value={questionText}
                            onChange={(e) => setQuestionText(e.target.value)}
                            className="text-xs p-2 flex-1 border border-gray-300 rounded-lg focus:outline-blue-900 bg-white"
                          />
                          <button
                            onClick={() => handlePostQuestion(rev.id)}
                            className="text-xs bg-gray-900 text-white px-4 py-2 rounded-lg font-bold hover:bg-gray-800 whitespace-nowrap"
                          >
                            ตั้งคำถาม
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}