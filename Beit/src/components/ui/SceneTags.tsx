import { SCENE_TAGS } from '../../assets/alpineTowerMedia';

export function SceneTags() {
  return (
    <>
      {SCENE_TAGS.map((tag) => (
        <div key={tag.text} className="tag" aria-hidden="true">
          <span>{tag.text}</span>
          <i />
          <b />
        </div>
      ))}
    </>
  );
}
