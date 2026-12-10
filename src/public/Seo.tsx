import { Helmet } from 'react-helmet-async';

export default function Seo({title,description,image,canonical}:{title:string;description:string;image?:string;canonical?:string}){
  return <Helmet>
    <title>{title}</title>
    <meta name="description" content={description}/>
    {canonical&&<link rel="canonical" href={canonical}/>}
    <meta property="og:title" content={title}/>
    <meta property="og:description" content={description}/>
    {image&&<meta property="og:image" content={image}/>}
    <meta name="twitter:card" content="summary_large_image"/>
  </Helmet>;
}
