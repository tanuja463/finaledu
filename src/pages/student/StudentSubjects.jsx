import { allSubjects } from "../../data/subjectsData";

export default function StudentSubjects() {
  return (
    <div style={{ padding: "2rem" }}>
      <h1>Student Subjects</h1>

      {allSubjects.map((sub) => (
        <div key={sub.id}>
          <h3>{sub.title}</h3>
        </div>
      ))}
    </div>
  );
}