/* Apply the mobile viewport only to ENGR 103, without changing jemdoc defaults. */
if (!document.querySelector('meta[name="viewport"]')) {
  var courseViewport = document.createElement('meta');
  courseViewport.name = 'viewport';
  courseViewport.content = 'width=device-width, initial-scale=1';
  document.head.appendChild(courseViewport);
}
