import React, { useState } from 'react';
import {
  CircleHelp,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ArrowRight
} from 'lucide-react';

import { SectionLabel, PageTitle } from '../components/ui';

const sections = [
  {
    id: 'explore',
    title: 'Explore Research',
    description: 'Discover research topics and related papers.',
    steps: [
      'Enter your research topic or problem statement.',
      'Refine your problem statement using AI.',
      'Read the generated research context.',
      'Explore relevant research papers.',
      'Review the sources before continuing.'
    ]
  },
  {
    id: 'novelty',
    title: 'Novelty Check',
    description: 'Evaluate the originality of your research idea.',
    steps: [
      'Enter your research problem statement.',
      'Run the novelty check.',
      'Review the similarity and novelty results.',
      'Compare your idea with existing research papers.',
      'Identify how your proposed research differs.',
      'Remember that a novelty score is not proof of originality.'
    ]
  },
  {
    id: 'gaps',
    title: 'Research Gaps',
    description: 'Identify potential gaps in existing research.',
    steps: [
      'Upload a research paper or use papers from Explore.',
      'Run the research gap analysis.',
      'Review the identified research gaps.',
      'Check supporting evidence from the original paper.',
      'Select one or multiple relevant research gaps.',
      'Continue to Experiment Plan.'
    ]
  },
  {
    id: 'experiment',
    title: 'Experiment Plan',
    description: 'Build a structured research methodology.',
    steps: [
      'Select relevant gaps from Research Gaps.',
      'Open the Experiment Plan section.',
      'Generate an experiment plan.',
      'Review suggested datasets and methodologies.',
      'Review baselines and evaluation metrics.',
      'Verify feasibility and supporting references.'
    ]
  },
  {
    id: 'writer',
    title: 'Draft Paper',
    description: 'Create and refine your research paper.',
    steps: [
      'Enter your research topic and relevant information.',
      'Choose the paper section you want to generate.',
      'Generate content using AI.',
      'Review and edit the generated content.',
      'Verify all citations and academic claims.',
      'Complete the remaining paper sections.',
      'Download your completed draft.'
    ]
  },
  {
    id: 'mentors',
    title: 'My Mentors',
    description: 'Connect with research mentors.',
    steps: [
      'Browse available mentor profiles.',
      'Review their qualifications and expertise.',
      'Check their hourly consultation prices.',
      'Select a mentor based on your research requirements.',
      'Booking and payment availability may vary.'
    ]
  }
];

const faqs = [
  {
    question: 'Can I use each research tool independently?',
    answer:
      'Yes. You can use Explore, Novelty Check, Research Gaps and Draft Paper independently. Selected research gaps are connected to the Experiment Plan.'
  },
  {
    question: 'Can I select multiple research gaps?',
    answer:
      'Yes. Select multiple relevant gaps according to your research objectives. Your selected gaps will be available in the Experiment Plan.'
  },
  {
    question: 'Is AI-generated content always accurate?',
    answer:
      'No. Always verify generated information, research findings, citations and references before using them academically.'
  },
  {
    question: 'What does a medium novelty score mean?',
    answer:
      'Your idea may have similarities with existing research. Review the closest papers and identify differences in methodology, datasets or evaluation.'
  },
  {
    question: 'Can I edit my generated research paper?',
    answer:
      'Yes. Open Draft Paper, select the relevant section and edit the generated content before downloading your draft.'
  },
  {
    question: 'How can I book a research mentor?',
    answer:
      'Open My Mentors and review available profiles. Follow the booking instructions when the booking service is available.'
  },
  {
    question: 'Can I publish AI-generated research directly?',
    answer:
      'AI-generated content should be reviewed, verified and revised by the researcher. Follow your institution and journal policies regarding AI usage.'
  }
];

export function HelpGuide({ onNavigate }) {
  const [activeGuide, setActiveGuide] = useState(null);
  const [activeFaq, setActiveFaq] = useState(null);

  const toggleGuide = (id) => {
    setActiveGuide(current => current === id ? null : id);
  };

  const toggleFaq = (index) => {
    setActiveFaq(current =>
      current === index ? null : index
    );
  };

  return (
    <>
      <PageTitle
        eyebrow="HELP CENTER"
        title="Help & guide"
        description="Learn how to use Research Mentor AI and complete your research journey."
      />

      <section className="help-hero">
        <div>
          <span className="hero-badge">
            <CircleHelp size={14} />
            RESEARCH TOOLS GUIDE
          </span>

          <h2>How can we help you?</h2>

          <p>
            Explore our step-by-step guides to understand
            every research tool available on the platform.
            Click any section below to get started.
          </p>
        </div>

        <div className="help-visual">
          <Sparkles size={42} />
          <span>
            Your research journey starts here.
          </span>
        </div>
      </section>

      <SectionLabel>STEP-BY-STEP GUIDES</SectionLabel>

      <div className="help-grid"
           style={{ alignItems: 'start' }}>

        {sections.map((section, index) => {
          const isOpen = activeGuide === section.id;

          return (
            <article
              className="help-card"
              key={section.id}
            >
              <span>{index + 1}</span>

              <div style={{ flex: 1, minWidth: 0 }}>

                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`guide-${section.id}`}
                  onClick={() => toggleGuide(section.id)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    width: '100%',
                    gap: '12px',
                    border: 'none',
                    background: 'transparent',
                    color: 'inherit',
                    textAlign: 'left',
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  <span style={{ fontWeight: 800 }}>
                    {section.title}
                  </span>

                  {isOpen
                    ? <ChevronUp size={18} />
                    : <ChevronDown size={18} />
                  }
                </button>

                <p style={{ marginTop: '6px' }}>
                  {section.description}
                </p>

                {isOpen && (
                  <div
                    id={`guide-${section.id}`}
                    style={{
                      marginTop: '15px',
                      paddingTop: '12px',
                      borderTop: '1px solid #e5e7eb'
                    }}
                  >
                    <strong>How to use:</strong>

                    <ol
                      style={{
                        paddingLeft: '20px',
                        fontSize: '13px',
                        lineHeight: 1.8,
                        marginTop: '10px',
                        marginBottom: '15px'
                      }}
                    >
                      {section.steps.map((step, i) => (
                        <li
                          key={i}
                          style={{ marginBottom: '7px' }}
                        >
                          {step}
                        </li>
                      ))}
                    </ol>

                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() =>
                        onNavigate(section.id)
                      }
                    >
                      Open {section.title}
                      <ArrowRight size={15} />
                    </button>

                  </div>
                )}

              </div>
            </article>
          );
        })}
      </div>

      <section className="help-faq panel">
        <SectionLabel>
          FREQUENTLY ASKED QUESTIONS
        </SectionLabel>

        <div
          className="faq-grid"
          style={{ gridTemplateColumns: '1fr' }}
        >
          {faqs.map((faq, index) => {
            const isOpen = activeFaq === index;

            return (
              <div key={index}>

                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-${index}`}
                  onClick={() => toggleFaq(index)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    gap: '12px',
                    border: 'none',
                    background: 'transparent',
                    color: 'inherit',
                    textAlign: 'left',
                    padding: 0,
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: 700
                  }}
                >
                  {faq.question}

                  {isOpen
                    ? <ChevronUp size={18} />
                    : <ChevronDown size={18} />
                  }
                </button>

                {isOpen && (
                  <p
                    id={`faq-${index}`}
                    style={{
                      marginTop: '12px',
                      fontSize: '13px',
                      lineHeight: 1.8
                    }}
                  >
                    {faq.answer}
                  </p>
                )}

              </div>
            );
          })}
        </div>
      </section>

      <section
        className="panel"
        style={{ marginTop: '20px', padding: '20px' }}
      >
        <SectionLabel>RESEARCH BEST PRACTICES</SectionLabel>

        <ul
          style={{
            paddingLeft: '20px',
            fontSize: '13px',
            lineHeight: 2
          }}
        >
          <li>Always verify AI-generated information.</li>
          <li>Use reliable academic sources.</li>
          <li>Avoid plagiarism and verify citations.</li>
          <li>Follow ethical research guidelines.</li>
          <li>Review your methodology before implementation.</li>
          <li>Protect confidential research data.</li>
        </ul>
      </section>
    </>
  );
}