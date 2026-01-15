import { Building2 } from 'lucide-react';

const companies = [
  { name: 'TechCorp', employees: '500+' },
  { name: 'InnovateLabs', employees: '1,200+' },
  { name: 'GrowthCo', employees: '300+' },
  { name: 'ScaleUp Inc', employees: '800+' },
  { name: 'TeamFlow', employees: '150+' },
];

/**
 * Social Proof section component
 * Displays logos/names of companies using the platform
 */
export function SocialProof() {
  return (
    <section className="border-y bg-muted/50">
      <div className="container py-12">
        <p className="text-center text-sm font-medium text-muted-foreground mb-8">
          TRUSTED BY LEADING COMPANIES
        </p>
        <div className="flex flex-wrap items-center justify-center gap-8 md:gap-12">
          {companies.map((company) => (
            <div
              key={company.name}
              className="flex flex-col items-center gap-2 opacity-60 hover:opacity-100 transition-opacity"
            >
              <div className="flex items-center gap-2">
                <Building2 className="h-8 w-8" />
                <span className="text-lg font-semibold">{company.name}</span>
              </div>
              <span className="text-xs text-muted-foreground">
                {company.employees} employees
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
