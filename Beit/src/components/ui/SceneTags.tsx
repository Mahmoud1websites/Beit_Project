import { SCENE_TAGS } from '../../assets/alpineTowerMedia';

export function SceneTags() {
  return (
    <>
      {SCENE_TAGS.map((tag) => (
        <div
          key={tag.text}
          className="tag"
          data-k={tag.k}
          data-u={tag.u}
          data-v={tag.v}
          data-in={tag.inTime}
          data-out={tag.outTime}
        >
          <span>{tag.text}</span>
          <i />
          <b />
        </div>
      ))}
    </>
  );
}
