import React from 'react';
import { SoftUICard, SoftUICardHeader, SoftUICardTitle, SoftUICardContent } from '../ui/card';

type Company = {
  name: string;
  description: string;
  innovation?: string;
  disruption?: string;
  founded?: string;
  initiative_year?: string;
  funding?: string;
  notable_development?: string;
};

type DisruptiveCompaniesProps = {
  startups: Company[];
  established_disruptors: Company[];
  market_insight: string;
};

const DisruptiveCompaniesCard = ({ data }: { data: DisruptiveCompaniesProps | null }) => {
  if (!data) return null;

  return (
    <SoftUICard className='DCS'>
      <SoftUICardHeader>
        <SoftUICardTitle className='DCS'>Disruptive Companies & Startups (dummy data for now)</SoftUICardTitle>
      </SoftUICardHeader>
      <SoftUICardContent>
        <div className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Innovative Startups</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.startups.map((startup, index) => (
                <div 
                  key={index} 
                  className="p-4 rounded-md" 
                  style={{
                    backgroundColor: '#ddd9c6',
                    border: '1px solid',
                    boxShadow: '#9199a2 2px 2px 2px inset, #caba7b -2px -2px 11px inset'
                  }}
                >
                  <h4 className="font-bold">{startup.name}</h4>
                  <p className="text-sm text-muted-foreground mb-2">{startup.description}</p>
                  <div className="text-xs space-y-1">
                    {startup.innovation && <p><span className="font-medium">Innovation:</span> {startup.innovation}</p>}
                    {startup.founded && <p><span className="font-medium">Founded:</span> {startup.founded}</p>}
                    {startup.funding && <p><span className="font-medium">Funding:</span> {startup.funding}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-medium">Established Disruptors</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.established_disruptors.map((company, index) => (
                <div 
                  key={index} 
                  className="p-4 rounded-md" 
                  style={{
                    backgroundColor: '#ddd9c6',
                    border: '1px solid',
                    boxShadow: '#9199a2 2px 2px 2px inset, #caba7b -2px -2px 11px inset'
                  }}
                >
                  <h4 className="font-bold">{company.name}</h4>
                  <p className="text-sm text-muted-foreground mb-2">{company.description}</p>
                  <div className="text-xs space-y-1">
                    {company.disruption && <p><span className="font-medium">Disruption:</span> {company.disruption}</p>}
                    {company.initiative_year && <p><span className="font-medium">Initiative Year:</span> {company.initiative_year}</p>}
                    {company.notable_development && <p><span className="font-medium">Development:</span> {company.notable_development}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6" style={{
            backgroundColor: '#ddd9c6',
            border: '1px solid',
            padding: '15px',
            boxShadow: '#9199a2 2px 2px 2px inset, #caba7b -2px -2px 11px inset'
          }}>
            <h3 className="text-sm font-medium mb-2">Market Insight:</h3>
            <p className="text-muted-foreground">{data.market_insight}</p>
          </div>
        </div>
      </SoftUICardContent>
    </SoftUICard>
  );
};

export default DisruptiveCompaniesCard;