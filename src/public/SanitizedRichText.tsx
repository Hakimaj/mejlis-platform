import DOMPurify from 'dompurify';

export default function SanitizedRichText({html,className}:{html:string;className?:string}){
  const clean=DOMPurify.sanitize(html,{ALLOWED_TAGS:['b','strong','i','em','p','br','ul','ol','li','h2','h3','a'],ALLOWED_ATTR:['href','target','rel']});
  return <div className={className} dangerouslySetInnerHTML={{__html:clean}} />;
}
