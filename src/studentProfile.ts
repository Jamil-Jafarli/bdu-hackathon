export const studentProfile = {
  fullName: 'Əliyev Tahir Mahir oğlu',
  university: 'Bakı Dövlət Universiteti',
  faculty: 'Tətbiqi riyaziyyat və kibernetika',
  specialty: 'İnformasiya təhlükəsizliyi',
  educationLevel: 'Bakalavriat',
  admissionYear: '2023',
};

export function currentDateInputValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function automaticApplicationValues() {
  return {
    fullName: studentProfile.fullName,
    faculty: studentProfile.faculty,
    specialty: studentProfile.specialty,
    currentUniversity: studentProfile.university,
    currentSpecialty: studentProfile.specialty,
    applicationDate: currentDateInputValue(),
  };
}
