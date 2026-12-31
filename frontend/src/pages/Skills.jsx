import { useMemo, useState } from 'react';
import PageHead from '../components/Layout/PageHead';
import LoadState from '../components/Layout/LoadState';
import SkillRow from '../components/Skills/SkillRow';
import SkillForm from '../components/Admin/SkillForm';
import { usePageMeta, usePortfolio, useSite } from '../context/contexts';
import { skillsMeta } from '../lib/seo';
import { countProjectsBySkill, groupSkills } from '../lib/projects';
import './Skills.css';

const Skills = () => {
  usePageMeta(skillsMeta());
  const { projects, skills, status } = usePortfolio();
  const { isAdminMode } = useSite();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);

  const used = useMemo(() => countProjectsBySkill(projects), [projects]);
  const query = search.trim().toLowerCase();
  const groups = groupSkills(
    skills.filter((skill) => `${skill.skill} ${skill.skill_type}`.toLowerCase().includes(query)),
  );

  return (
    <>
      <PageHead
        title="Skills"
        action={isAdminMode && status === 'ready' && (
          <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>Add skill</button>
        )}
      >
        <p>The tools I use to move data, build with AI and ship apps. Linked skills lead to the projects that use them.</p>
      </PageHead>
      <div className="wrap page">
        {status !== 'ready' ? <LoadState /> : (
          <>
            <label className="skill-search">
              <span className="sr-only">Find a skill</span>
              <input type="search" value={search} placeholder={`Find one of ${skills.length} skills`} onChange={(event) => setSearch(event.target.value)} />
            </label>
            {groups.length > 0 ? (
              <div className="skill-columns">
                {groups.map((group) => (
                  <section key={group.type}>
                    <h2>{group.type}</h2>
                    <ul>
                      {group.skills.map((skill) => (
                        <SkillRow key={skill.skill_key} skill={skill} isUsed={used.has(skill.skill)} onEdit={isAdminMode ? setEditing : undefined} />
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            ) : (
              <p className="empty">Nothing here by that name.</p>
            )}
          </>
        )}
      </div>
      {editing && <SkillForm skill={editing.skill_key ? editing : null} onClose={() => setEditing(null)} />}
    </>
  );
};

export default Skills;
