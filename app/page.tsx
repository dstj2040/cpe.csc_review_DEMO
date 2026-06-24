"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import Link from "next/link";
import ReviewModal from "@/components/ReviewModal";

interface Subject {
  id: string;
  name_th: string;
  name_en: string;
  description: string;
  reviews?: any[];
}

export default function HomePage() {
  const supabase = createClient();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [user, setUser] = useState<any>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // 🌟 เติม 2 บรรทัดนี้เพิ่มเข้าไปด้านบนสุดของฟังก์ชันครับ (ถ้ายังไม่มี)
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // ข้อมูลฟอร์มเพิ่มวิชาใหม่ (ใส่ไว้ใกล้ๆ กันได้เลย)
  const [newId, setNewId] = useState("");
  const [newNameTh, setNewNameTh] = useState("");
  const [newNameEn, setNewNameEn] = useState("");

  const [activeDropdown, setActiveDropdown] = useState<string | null>(null); // เก็บ id ของวิชาที่กำลังเปิดเมนูอยู่
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null); // เก็บ id ของวิชาที่กำลังกดแก้ไข

  // สำหรับฟอร์มแก้ไขข้อมูล
  const [editNameTh, setEditNameTh] = useState("");
  const [editNameEn, setEditNameEn] = useState("");
  const [editNewId, setEditNewId] = useState("");

  // จุดที่ 1: useEffect สำหรับดึงข้อมูลอย่างเดียว (เอาฟังก์ชันกรองข้อมูลออกไปแล้ว)
  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        // ดึงข้อมูล role จากตาราง profiles
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

        // 🌟 ล็อกสิทธิ์ isAdmin: ต้องมี role เป็น admin และต้องเป็นอีเมลของคุณเท่านั้น
        if (
          profile &&
          profile.role === "admin" &&
          user.email === "dusita.jo@ku.th"
        ) {
          setIsAdmin(true);
          setUser({ ...user, role: "admin" });
        } else {
          setIsAdmin(false);
          setUser({ ...user, role: "student" });
        }
      } else {
        setUser(null);
        setIsAdmin(false);
      }
    };
    checkUser();

    const fetchSubjects = async () => {
      const { data, error } = await supabase
        .from("subjects")
        .select("*, reviews(*, instructors(*))");
      if (data) setSubjects(data);
    };
    fetchSubjects();

    const closeAllDropdowns = () => setActiveDropdown(null);
    window.addEventListener("click", closeAllDropdowns);
    return () => window.removeEventListener("click", closeAllDropdowns);
  }, []);

  // จุดที่ 2: ย้ายระบบกรองข้อมูล (Filter) ออกมาอยู่ข้างนอก ตรงนี้ส่งผลให้เสิร์ชได้จริง ไม่ติดเออเร่อ
  const filteredSubjects = subjects.filter((subject) => {
    const query = searchQuery.toLowerCase().trim();

    // ค้นหาตาม รหัสวิชา, ชื่อภาษาไทย, ชื่อภาษาอังกฤษ
    const matchSubject =
      subject.id.toLowerCase().includes(query) ||
      subject.name_th.toLowerCase().includes(query) ||
      subject.name_en.toLowerCase().includes(query);

    // ค้นหาตาม ชื่ออาจารย์ผู้สอน ที่อยู่ในโพสต์รีวิวนั้นๆ
    const matchInstructor = subject.reviews?.some((rev: any) =>
      rev.instructors?.name?.toLowerCase().includes(query),
    );

    // ส่งคืนข้อมูลที่ตรงตามเงื่อนไขอย่างใดอย่างหนึ่ง
    return matchSubject || matchInstructor;
  });

  // ฟังก์ชันกดก๊อปปี้รหัสวิชาของคุณ (คงไว้เหมือนเดิม)
  const handleCopyCode = (id: string) => {
    navigator.clipboard.writeText(id);
    alert(
      `คัดลอกรหัสวิชา ${id} แล้ว! สามารถนำไปค้นหาในเว็บเช็คตารางเรียนมหาลัยได้เลย`,
    );
  };
  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newId || !newNameTh || !newNameEn)
      return alert("กรุณากรอกข้อมูลให้ครบถ้วน");

    const { error } = await supabase
      .from("subjects")
      .insert([{ id: newId, name_th: newNameTh, name_en: newNameEn }]);

    if (error) {
      alert("เกิดข้อผิดพลาด: " + error.message);
    } else {
      alert("เพิ่มรายวิชาสำเร็จ!");
      window.location.reload();
    }
  };
  const handleDeleteSubject = async (id: string, nameTh: string) => {
    if (
      confirm(
        `คุณแน่ใจใช่ไหมที่จะลบวิชา "${nameTh}" (${id}) ออกจากระบบ? การลบนี้จะทำให้รีวิวข้างในหายไปด้วย`,
      )
    ) {
      const { error } = await supabase.from("subjects").delete().eq("id", id);
      if (error) {
        alert("เกิดข้อผิดพลาดในการลบ: " + error.message);
      } else {
        alert("ลบรายวิชาเรียบร้อยแล้ว!");
        window.location.reload();
      }
    }
  };
  const handleEditSubject = async (e: React.FormEvent, originalId: string) => {
    e.preventDefault();
    if (!editNewId || !editNameTh || !editNameEn)
      return alert("กรุณากรอกข้อมูลให้ครบถ้วน");

    // 1. ส่งคำสั่งไปอัปเดตที่ Supabase
    const { error } = await supabase
      .from("subjects")
      .update({
        id: editNewId,
        name_th: editNameTh,
        name_en: editNameEn,
      })
      .eq("id", originalId);

    if (error) {
      alert("เกิดข้อผิดพลาดในการแก้ไข: " + error.message);
    } else {
      alert("แก้ไขข้อมูลรายวิชาสำเร็จ!");

      // 🌟 2. อัปเดตข้อมูลใน State ของหน้าบ้านทันที เพื่อให้ UI เปลี่ยนตามโดยไม่ต้องพึ่ง reload อย่างเดียว
      setSubjects((prevSubjects) =>
        prevSubjects.map((sub) =>
          sub.id === originalId
            ? {
                ...sub,
                id: editNewId,
                name_th: editNameTh,
                name_en: editNameEn,
              }
            : sub,
        ),
      );

      setEditingSubjectId(null); // ปิดโหมดฟอร์มแก้ไข
      setActiveDropdown(null); // ปิด dropdown
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 font-sans">
      {/* Navigation Bar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">💻</span>
            <h1 className="text-xl font-bold bg-gradient-to-r stream-blue from-blue-900 to-blue-900 bg-clip-text text-transparent">
              CPE.CSC Review
            </h1>
          </div>
          <div className="flex justify-between items-center p-4">
            <input
              type="text"
              placeholder="🔍 ค้นหารายวิชา รหัสวิชา"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full max-w-md p-2.5 text-sm border border-gray-300 rounded-xl focus:outline-blue-800 shadow-xs bg-white"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="text-xs text-red-500 ml-2 hover:underline"
              >
                ✕ ล้างการค้นหา
              </button>
            )}
          </div>
          <div>
            {user ? (
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-600 hidden md:inline">
                  ผู้ใช้งาน:{" "}
                  <strong className="text-gray-900">{user.email}</strong>
                </span>
                <button
                  onClick={() => {
                    supabase.auth.signOut();
                    window.location.reload();
                  }}
                  className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                >
                  ออกจากระบบ
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-700 rounded-lg shadow-sm transition-all transform active:scale-95 inline-block"
              >
                เข้าสู่ระบบ / สมัครสมาชิก
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* KU Schedule Banner */}
        <div className="mb-10 bg-gradient-to-r from-blue-50 to-blue-50 border border-blue-100 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start space-x-3">
            <span className="text-2xl mt-0.5">📌</span>
            <div>
              <h3 className="font-semibold text-blue-900">
                ตรวจสอบตารางเรียน มก. ฉกส.
              </h3>
              <p className="text-sm text-blue-700 mt-0.5">
                คัดลอกรหัสวิชาด้านล่าง แล้วนำไปค้นหาตารางเรียน ตึกเรียน
                และเซคชั่นที่เปิดสอนได้ทันที
              </p>
            </div>
          </div>
          <a
            href="https://misreg.csc.ku.ac.th/schedule_v2/index.php"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-xl shadow-sm transition-colors whitespace-nowrap"
          >
            ไปที่เว็บเช็คตารางเรียน ↗
          </a>
        </div>

        {/* Section Title */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">รายวิชาทั้งหมด</h2>
            <p className="text-sm text-gray-500 mt-1">
              รวมวิชาเรียนภาควิชาวิศวกรรมคอมพิวเตอร์
              เลือกดูรีวิวจากรุ่นพี่ได้เลย
            </p>
          </div>
          {/*stop here*/}
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 text-xs font-semibold bg-blue-200 text-gray-700 rounded-full">
              {subjects.length} วิชาในระบบ
            </span>

            {/* 🔄 จุดเช็คที่ 1: ตรวจดูว่าใช้เงื่อนไข {user && ( ... )} แบบนี้แล้วหรือยัง */}
            {user && (
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="px-3 py-1 text-xs font-semibold bg-blue-200 hover:bg-blue-100 text-gray-700 rounded-full transition-colors flex items-center gap-1 shadow-xs"
              >
                {showAddForm ? "✕ ปิดฟอร์ม" : "➕ เพิ่มวิชา"}
              </button>
            )}
          </div>
        </div>
        {/*stop here*/}
        {/* 🌟 ฟอร์มเพิ่มวิชาใหม่ จะแสดงเมื่อ isAdmin เป็น true และกดเปิดปุ่มเพิ่มวิชา */}
        {user && showAddForm && (
          <form
            onSubmit={handleAddSubject}
            className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm mb-12 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200"
          >
            <div className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-1">
              🛠️ สำหรับผู้ดูแลระบบ: เพิ่มรายวิชาใหม่
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  รหัสวิชา
                </label>
                <input
                  type="text"
                  placeholder="เช่น 01204111"
                  value={newId}
                  onChange={(e) => setNewId(e.target.value)}
                  className="w-full p-2 text-xs border border-gray-300 rounded-xl focus:outline-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  ชื่อวิชา (ภาษาไทย)
                </label>
                <input
                  type="text"
                  placeholder="เช่น แกนประมวลผล..."
                  value={newNameTh}
                  onChange={(e) => setNewNameTh(e.target.value)}
                  className="w-full p-2 text-xs border border-gray-300 rounded-xl focus:outline-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  ชื่อวิชา (ภาษาอังกฤษ)
                </label>
                <input
                  type="text"
                  placeholder="เช่น Computer..."
                  value={newNameEn}
                  onChange={(e) => setNewNameEn(e.target.value)}
                  className="w-full p-2 text-xs border border-gray-300 rounded-xl focus:outline-blue-500"
                  required
                />
              </div>
            </div>
            <div className="mt-3 flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold bg-blue-900 hover:bg-blue-800 text-white rounded-xl transition-colors"
              >
                บันทึกรายวิชาเข้าสู่ระบบ
              </button>
            </div>
          </form>
        )}
        {/*end new subject form */}
        {/* Course Grid */}
        {/* 🌟 จุดเริ่มต้นตารางการ์ดวิชา */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.length === 0 ? (
            <div className="col-span-full bg-white border border-gray-200 rounded-2xl p-12 text-center text-gray-500">
              📭 ยังไม่มีข้อมูลวิชาในระบบ
            </div>
          ) : (
            filteredSubjects.map((subject) => (
              <div
                key={subject.id}
                className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-blue-200 transition-all flex flex-col justify-between group relative"
              >
                {/* เช็คเงื่อนไข: หากกำลังกดแก้ไขวิชานี้ ให้แสดงฟอร์มแทนเนื้อหาการ์ดปกติ */}
                {editingSubjectId === subject.id ? (
                  <form
                    onSubmit={(e) => handleEditSubject(e, subject.id)}
                    className="space-y-3 w-full"
                  >
                    <div className="text-xs font-bold text-blue-900 flex items-center gap-1">
                      ✏️ แก้ไขข้อมูลรายวิชา
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">
                        รหัสวิชา
                      </label>
                      <input
                        type="text"
                        value={editNewId}
                        onChange={(e) => setEditNewId(e.target.value)}
                        className="w-full p-2 text-xs border border-gray-200 rounded-xl focus:outline-blue-900 font-mono"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">
                        ชื่อภาษาไทย
                      </label>
                      <input
                        type="text"
                        value={editNameTh}
                        onChange={(e) => setEditNameTh(e.target.value)}
                        className="w-full p-2 text-xs border border-gray-200 rounded-xl focus:outline-blue-900"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">
                        ชื่อภาษาอังกฤษ
                      </label>
                      <input
                        type="text"
                        value={editNameEn}
                        onChange={(e) => setEditNameEn(e.target.value)}
                        className="w-full p-2 text-xs border border-gray-200 rounded-xl focus:outline-blue-500"
                        required
                      />
                    </div>

                    <div className="flex gap-2 justify-end pt-2 border-t border-gray-50 mt-4">
                      <button
                        type="button"
                        onClick={() => setEditingSubjectId(null)}
                        className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition-colors"
                      >
                        ยกเลิก
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors"
                      >
                        บันทึก
                      </button>
                    </div>
                  </form>
                ) : (
                  /* 📄 โหมดปกติ: แสดงข้อมูลวิชาเดิม */
                  <>
                    <div>
                      {/* แถวบนสุด: รหัสวิชาด้านซ้าย + Hamburger เมนูด้านขวา */}
                      <div className="flex items-center justify-between mb-3">
                        <span className="px-2.5 py-1 text-xs font-bold bg-blue-50 text-blue-700 rounded-md group-hover:bg-blue-100 transition-colors font-mono">
                          {subject.id}
                        </span>

                        {/* ปรับเงื่อนไขใหม่: ขอแค่ล็อกอิน (มี user) ก็จะเห็นปุ่มสามจุดจัดการวิชา */}
                        {user && (
                          <div className="relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation(); // ป้องกันไม่ให้ทะลุไปโดน event อื่นของการ์ด
                                setActiveDropdown(
                                  activeDropdown === subject.id
                                    ? null
                                    : subject.id,
                                );
                              }}
                              className="p-1 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors font-bold text-xs"
                              title="จัดการวิชา"
                            >
                              •••
                            </button>

                            {/* เมนูย่อยที่จะ Dropdown เด้งลงมา */}
                            {activeDropdown === subject.id && (
                              <div className="absolute right-0 mt-1 w-36 bg-white border border-gray-200 rounded-xl shadow-lg z-50 py-1 text-xs animate-in fade-in slide-in-from-top-1 duration-150">
                                {/* ปุ่มแก้ไขข้อมูล: ทุกคนที่ล็อกอินสามารถกดเล่นได้หมด */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingSubjectId(subject.id);
                                    setEditNewId(subject.id);
                                    setEditNameTh(subject.name_th);
                                    setEditNameEn(subject.name_en);
                                    setActiveDropdown(null);
                                  }}
                                  className="w-full text-left px-4 py-2 text-gray-700 hover:bg-slate-50 flex items-center gap-1.5 font-medium"
                                >
                                  ✏️ แก้ไขข้อมูล
                                </button>

                                {/* 🔒 ปุ่มลบวิชา: ล็อกสิทธิ์แน่นหนา โชว์ให้เห็นเฉพาะแอดมิน dusita.jo@ku.th เท่านั้น */}
                                {(isAdmin ||
                                  user?.email === "dusita.jo@ku.th") && (
                                  <>
                                    <hr className="border-gray-100" />
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteSubject(
                                          subject.id,
                                          subject.name_th,
                                        );
                                        setActiveDropdown(null);
                                      }}
                                      className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 flex items-center gap-1.5 font-medium"
                                    >
                                      🗑️ ลบวิชานี้
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <h3 className="text-lg font-bold text-gray-900 leading-snug line-clamp-2 mb-1">
                        {subject.name_th}
                      </h3>
                      <p className="text-sm text-gray-400 font-medium line-clamp-2 mb-4">
                        {subject.name_en}
                      </p>
                    </div>

                    {/* Action Buttons ด้านล่างสุด */}
                    <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-gray-100">
                      <button
                        onClick={() => setSelectedSubject(subject)}
                        className="w-full inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 rounded-xl transition-colors shadow-sm"
                      >
                        🔍 ดูรีวิว
                      </button>
                      <button
                        onClick={() => handleCopyCode(subject.id)}
                        className="w-full inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
                      >
                        📋 คัดลอกรหัส
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>

        {/* 🌟 โซนเรียกเปิดหน้าต่างเขียนรีวิว (Review Modal) */}
        {/* 🔄 ปรับโค้ดตรงช่องเรียกใช้ ReviewModal ในไฟล์ app/page.tsx */}
        {selectedSubject && (
          <ReviewModal
            subjectId={selectedSubject.id}
            subjectName={selectedSubject.name_th}
            user={user}
            onClose={() => setSelectedSubject(null)}
            onSelectInstructor={(instructorName) => {
              setSearchQuery(instructorName);
            }}
            // 🌟 เติมฟังก์ชันนี้เข้าไป เพื่อให้เวลาป๊อปอัพบันทึกเสร็จ หน้าต่างหลักจะสั่งดึงข้อมูลใหม่มาโชว์ทันที
            onReviewAdded={() => {
              // เอาชื่อฟังก์ชันที่ใช้ดึงข้อมูลรีวิวหรือดึงข้อมูลวิชาในหน้าหลักของคุณมาวางตรงนี้ครับ เช่น
              // fetchReviews(); หรือ fetchSubjects();
            }}
          />
        )}
      </main>
    </div>
  );
}
