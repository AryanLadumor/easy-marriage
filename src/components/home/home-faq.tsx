import { Icon } from "./icon";

const questions = [
  ["What is EasyMarriage?", "EasyMarriage brings wedding events, tasks, guests, expenses, and invitations together in one workspace."],
  ["Can I manage multiple events within my wedding?", "Yes. One wedding can include several events, each with its own schedule and guest list."],
  ["Do guests need to create an account?", "Guests can view their invitations and RSVP through a personal link."],
  ["Can my family help plan the wedding?", "Couples can invite family members or planners as organizers so they can help coordinate the wedding."],
  ["Can I publish a wedding website?", "You can choose a theme and publish selected wedding details. Private RSVPs and galleries use invitation-based access."],
  ["How can I request early access?", "Early-access requests aren’t open yet."],
] as const;

export function HomeFaq() {
  return (
    <section className="home-section home-tinted" id="faq">
      <div className="home-container faq-container">
        <h2>Frequently asked questions</h2>
        <div className="faq-list">
          {questions.map(([question, answer]) => (
            <details className="home-faq" key={question}>
              <summary>{question}<Icon name="chevron" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
