import { useParams } from "react-router-dom";
import { allSubjects } from "../../data/subjectsData";


export default function CourseDetail() {
  const { id } = useParams();

  const subject = allSubjects.find((s) => s.id === id);

  if (!subject) return <h2>Subject not found</h2>;

  return (
    <div style={{ padding: "2rem" }}>
      <h1>{subject.title}</h1>

      {subject.pages.map((page, index) => (
        <div key={index}>
          <h3>{page.title}</h3>
          <p>{page.content}</p>
        </div>
      ))}
    </div>
  );
}