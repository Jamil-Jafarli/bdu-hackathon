import { Building2, Check, ChevronDown, Download, ExternalLink, FileText, LockKeyhole, PenLine, Sparkles } from 'lucide-react';
import {
  applicationTemplates,
  getApplicationTemplate,
  type ApplicationTemplateId,
  type ApplicationValues,
} from './applicationTemplates';

type ApplicationFormProps = {
  selectedTemplateId?: ApplicationTemplateId;
  values: ApplicationValues;
  onSelect: (id: ApplicationTemplateId) => void;
  onChange: (key: string, value: string) => void;
  onDownloadBlank: (id: ApplicationTemplateId) => void;
};

const automaticFieldKeys = new Set([
  'fullName',
  'faculty',
  'specialty',
  'currentUniversity',
  'currentSpecialty',
  'applicationDate',
]);

export default function ApplicationForm({
  selectedTemplateId,
  values,
  onSelect,
  onChange,
  onDownloadBlank,
}: ApplicationFormProps) {
  const selectedTemplate = getApplicationTemplate(selectedTemplateId);

  return (
    <div className="application-form-builder">
      <div className="template-library-heading">
        <div>
          <h2>Ərizə formasını seçin</h2>
          <p>Hazır formanı seçin və yalnız boş sahələri əllə doldurun.</p>
        </div>
        <span>{applicationTemplates.length} hazır forma</span>
      </div>
      <div className={`template-library ${selectedTemplate ? 'has-selection' : ''}`}>
        {applicationTemplates.map(template => {
          const selected = template.id === selectedTemplateId;
          return (
            <button
              type="button"
              key={template.id}
              className={`template-option ${selected ? 'selected' : ''}`}
              onClick={() => onSelect(template.id)}
              aria-pressed={selected}
            >
              <span className="template-option-icon"><FileText size={19} /></span>
              <span className="template-option-copy">
                <strong>{template.title}</strong>
                <span>{template.description}</span>
                <small><Building2 size={12} /> {template.destination}</small>
              </span>
              {selected && <span className="template-option-check"><Check size={12} strokeWidth={3} /></span>}
            </button>
          );
        })}
      </div>

      {selectedTemplate ? (
        <div className="manual-template-section">
          <div className="manual-template-heading">
            <div className="manual-template-title">
              <span><PenLine size={20} /></span>
              <div><small>Seçilmiş hazır forma</small><h3>{selectedTemplate.title}</h3></div>
            </div>
            <button type="button" onClick={() => onDownloadBlank(selectedTemplate.id)}><Download size={15} /> Boş formanı endir</button>
          </div>
          <div className="manual-form-note"><Sparkles size={16} /><span>Sabit başlıqlar və rəsmi mətn quruluşu hazırdır. Siz yalnız aşağıdakı xanaları doldurursunuz. <b>*</b> işarəli sahələr mütləqdir.</span></div>
          <div className="form-grid application-fields">
            {selectedTemplate.fields.map(field => {
              const fieldId = `application-${selectedTemplate.id}-${field.key}`;
              const type = field.type || 'text';
              const automatic = automaticFieldKeys.has(field.key);
              return (
                <label className={`field ${field.full || type === 'textarea' ? 'full' : ''} ${automatic ? 'automatic-field' : ''}`} key={field.key} htmlFor={fieldId}>
                  <span>{field.label} {field.required && <b>*</b>} {automatic && <small className="auto-field-note"><LockKeyhole size={12} /> Profildən avtomatik</small>}</span>
                  {type === 'textarea' ? (
                    <textarea
                      id={fieldId}
                      rows={4}
                      value={values[field.key] || ''}
                      onChange={event => onChange(field.key, event.target.value)}
                      placeholder={field.placeholder}
                      required={field.required}
                    />
                  ) : type === 'select' ? (
                    <span className="select-wrap">
                      <select
                        id={fieldId}
                        value={values[field.key] || ''}
                        onChange={event => onChange(field.key, event.target.value)}
                        required={field.required}
                      >
                        <option value="" disabled>Seçin</option>
                        {field.options?.map(option => <option value={option} key={option}>{option}</option>)}
                      </select>
                      <ChevronDown size={16} />
                    </span>
                  ) : (
                    <input
                      id={fieldId}
                      type={type}
                      value={values[field.key] || ''}
                      onChange={event => onChange(field.key, event.target.value)}
                      placeholder={field.placeholder}
                      required={field.required}
                      readOnly={automatic}
                      aria-readonly={automatic || undefined}
                    />
                  )}
                </label>
              );
            })}
          </div>
          <div className="route-card application-route">
            <div className="route-card-icon"><Building2 size={24} /></div>
            <div className="route-card-copy">
              <span className="eyebrow"><Sparkles size={13} /> Formanın təqdim olunacağı ünvan</span>
              <strong>{selectedTemplate.destination}</strong>
              <p>{selectedTemplate.destinationDetail}</p>
              <a href={selectedTemplate.sourceUrl} target="_blank" rel="noreferrer">{selectedTemplate.sourceLabel} <ExternalLink size={11} /></a>
            </div>
          </div>
          {selectedTemplate.id === 'transfer' && (
            <div className="transfer-flow">
              <div className="transfer-flow-heading"><Building2 size={20} /><div><strong>Nazirlik portalına təqdimat yolu</strong><span>Daxili yoxlamadan transfer.edu.az-a qədər</span></div></div>
              <ol>
                <li><span>1</span><div><strong>BDU-da ilkin yoxlama</strong><p>Ərizə və əlavələr Tədrisin Təşkili və İdarəolunması Mərkəzində yoxlanılır.</p></div></li>
                <li><span>2</span><div><strong>Viza və sənəd paketi</strong><p>Akademik məlumatlar təsdiqlənir, viza qoyulmuş ərizə və qoşmalar hazırlanır.</p></div></li>
                <li><span>3</span><div><strong>Portalda təqdimat</strong><p>Təsdiqlənmiş sənədlər transfer.edu.az-da tələbənin şəxsi kabineti vasitəsilə təqdim olunur.</p></div></li>
              </ol>
              <a href="https://transfer.edu.az/" target="_blank" rel="noreferrer">transfer.edu.az portalını aç <ExternalLink size={14} /></a>
            </div>
          )}
        </div>
      ) : (
        <div className="template-empty-prompt"><FileText size={23} /><div><strong>Başlamaq üçün yuxarıdakı formalardan birini seçin</strong><span>Seçimdən sonra doldurulacaq xanalar və hazır mətn burada görünəcək.</span></div></div>
      )}
    </div>
  );
}
