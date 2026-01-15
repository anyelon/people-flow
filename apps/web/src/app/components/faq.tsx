'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../components/ui/accordion';

const faqs = [
  {
    question: 'How long does it take to get started?',
    answer:
      'Most teams are up and running within 30 minutes. Our guided setup wizard walks you through importing employee data, configuring workflows, and inviting your team. For larger organizations, our customer success team provides hands-on onboarding support.',
  },
  {
    question: 'Can I import my existing employee data?',
    answer:
      'Yes! You can upload employee data via CSV, or we can connect directly to your current HR system for automatic migration. We support imports from spreadsheets, ADP, BambooHR, and many other platforms. Our team will help ensure data accuracy during the transition.',
  },
  {
    question: 'Is my data secure?',
    answer:
      'Absolutely. We use bank-level encryption (AES-256) for data at rest and in transit. PeopleFlow is SOC 2 Type II certified, GDPR compliant, and regularly audited by third-party security firms. Enterprise plans include SSO, SAML, and advanced access controls.',
  },
  {
    question: 'What kind of support do you provide?',
    answer:
      'All plans include email support with response times under 4 hours. Professional plans get priority support with live chat. Enterprise customers receive a dedicated account manager, 24/7 phone support, and a guaranteed SLA with 99.9% uptime.',
  },
  {
    question: 'Can I cancel my subscription anytime?',
    answer:
      'Yes, you can cancel anytime with no penalties or fees. Your data remains accessible for 90 days after cancellation, giving you plenty of time to export everything you need. We also offer a 14-day free trial so you can try risk-free before committing.',
  },
  {
    question: 'Do you offer custom pricing for large teams?',
    answer:
      'Yes! Our Enterprise plan is customized based on your team size, feature requirements, and contract length. Contact our sales team for a personalized quote. We offer volume discounts starting at 500 employees.',
  },
  {
    question: 'What integrations are available?',
    answer:
      'PeopleFlow integrates with 50+ popular tools including Slack, Gmail, Outlook, ADP, Gusto, Greenhouse, Lever, and more. We also offer a REST API and Zapier integration for custom workflows. New integrations are added monthly based on customer requests.',
  },
  {
    question: 'Is there a mobile app?',
    answer:
      'Yes! PeopleFlow offers native mobile apps for iOS and Android. Employees can request time off, view their profiles, check company announcements, and access documents from anywhere. Managers can approve requests and view team information on the go.',
  },
];

/**
 * FAQ section component
 * Frequently asked questions with accordion interface
 */
export function FAQ() {
  return (
    <section className="bg-muted/50">
      <div className="container py-20 md:py-32">
        <div className="flex flex-col items-center gap-4 text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
            Frequently Asked Questions
          </h2>
          <p className="text-lg text-muted-foreground max-w-3xl">
            Have questions? We have answers. Can't find what you're looking for? Contact our support team.
          </p>
        </div>

        <div className="max-w-3xl mx-auto">
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`}>
                <AccordionTrigger className="text-left">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
