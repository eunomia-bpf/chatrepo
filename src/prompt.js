// Prompt for the final answer: the GitHub code search results, numbered from
// 1 so the model can cite them, followed by the question being answered.
function buildAnswerPrompt(items, question) {
  var prompt = "";
  prompt += "Github search results\n";
  prompt += "Found " + items.length + " results\n\n";

  for (var i = 0; i < items.length; i++) {
    var item = items[i];
    var n = i + 1;
    if (item.hasOwnProperty("name")) {
      prompt += "[" + n + "] Name:" + item.name + " Path:" + item.path + " URL:" + item.html_url + "\n";
    } else {
      prompt += "[" + n + "] Title:" + item.title + " URL:" + item.html_url + "\n";
    }
  }

  prompt += "\n";
  prompt += "Query: " + question + "\n\n";
  prompt += "Instructions: Using the provided Github Code search results, write a comprehensive reply to the given query. Make sure to cite results using [[number](URL)] notation after the reference. If the provided search results refer to multiple subjects with the same name, write separate answers for each subject.\n";
  return prompt;
}

module.exports = { buildAnswerPrompt };
